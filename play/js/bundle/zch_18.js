'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_18.js'] = 1;
// ==== js/sidequests.js ====
'use strict';
// SIDE QUESTS: a story for a landmark in each zone past the first (the first has the well, wellquest.js). Each is a list
// of steps; a person in the town beyond the zone hands it out, and each ends in something found nowhere else.
//   THE LANTERNS GO OUT (Twilight Grove)  Lamplighter Ves   the Sunken Cloister   a card: Lantern Soul
//   THE DEAD ENGINE     (Skyreach Isles)    Foundrywoman Hale the Old Foundry       a weapon: the Foundry Maul
//   THE PURPLE MITTEN   (Frozen Abyss)    Tam Two-Mittens   the Frozen Leviathan  a title and the Frost Charm
//   THE CROOKED GATE    (Verdant Fields)  Old Corvin        the dark teleporters  an S rank buff card and coins
// Steps: talk (to a person, by name) · visit (walk up to a landmark) · hunt (n kills in a zone) · evil (n evil NPCs beaten, evilgate.js) · boss (rises at a
// landmark, with a Guardian's kit, bosses.js). pr.sq = { id: { step, n } }; a quest not in pr.sq has not started.
const SIDE_QUESTS = [
  { id: 'lanterns', name: 'The Lanterns Go Out', lv: 18, zone: 1, town: 1, giver: 'Lamplighter Ves', steps: [
    { type: 'talk', who: 'Lamplighter Ves', say: ['Three lamps went dark last night. I lit them again. They went dark again, and the oil was still full.', 'Something is drinking the light. It comes from the old cloister in the Grove. Would you look?'], hint: 'Talk to Lamplighter Ves in Duskhollow' },
    { type: 'visit', lm: 'The Sunken Cloister', say: ['Every candle stub here has burned out from the inside.', 'Pale wicks hang in the air between the pillars. They were waiting for someone to come.'], hint: 'Go to the Sunken Cloister in Twilight Grove' },
    { type: 'hunt', zone: 1, n: 20, say: 'The wicks scatter into the woods. Thin them out.', hint: 'Hunt the wicks in Twilight Grove' },
    { type: 'boss', lm: 'The Sunken Cloister', label: 'The Wick Wraith', kit: 'unseen', hint: 'Return to the Sunken Cloister', say: 'The last of the light gathers into a shape.' },
    { type: 'talk', who: 'Lamplighter Ves', say: ['The lamps are holding. All of them.', 'This was burning in the Wraith, wasn\'t it? Keep it. A soul like that wants to stay lit.'], hint: 'Tell Lamplighter Ves' },
  ], reward(game) { game.pickup({ kind: 'card', item: makeCard('lanternsoul', 6), force: true }); return 'the LANTERN SOUL card, found nowhere else'; } },
  { id: 'engine', name: 'The Dead Engine', lv: 32, zone: 2, town: 2, giver: 'Foundrywoman Hale', steps: [
    { type: 'talk', who: 'Foundrywoman Hale', say: ['One of the old engines out in the Depths stopped last week. They never stop. Not in my family\'s memory.', 'Go and see what stopped it. I will have the tools ready.'], hint: 'Talk to Foundrywoman Hale in Cloudhold' },
    { type: 'visit', lm: 'The Old Foundry', say: ['The great gears have seized, packed with ash and chewed metal.', 'Whatever did this has been feeding here. Its young are everywhere.'], hint: 'Go to the Old Foundry in the Skyreach Isles' },
    { type: 'hunt', zone: 2, n: 25, say: 'Clear them out of the Depths so the engine can be opened.', hint: 'Clear the Skyreach Isles' },
    { type: 'boss', lm: 'The Old Foundry', label: 'The Engine Heart', kit: 'molten', hint: 'Return to the Old Foundry', say: 'The engine shudders. Something inside it opens its eyes.' },
    { type: 'talk', who: 'Foundrywoman Hale', say: ['I heard it from here. It is turning again.', 'Its core was still hot, so I poured it. This maul is the only one there will ever be. Take it.'], hint: 'Tell Foundrywoman Hale' },
  ], reward(game) {
    const pr = game.profile, g = makeGear('weapon', Math.min(9, (pr.lv >= 45 ? 8 : 7)), pr.cls);
    g.name = 'Foundry Maul'; g.unique = true; for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * 1.3);
    game.pickup({ kind: 'gear', item: g }); return 'the FOUNDRY MAUL, a one-of-a-kind weapon';
  } },
  { id: 'mitten', name: 'The Purple Mitten', lv: 48, zone: 3, town: 3, giver: 'Tam Two-Mittens', steps: [
    { type: 'talk', who: 'Tam Two-Mittens', say: ['I lost a mitten in the Crystal Garden. It is purple now. It was not purple before.', 'Auntie says leave it. But it moved. Mittens do not move. Please?'], hint: 'Talk to Tam Two-Mittens in Frostmere' },
    { type: 'visit', lm: 'The Crystal Garden', say: ['There it is, frozen into a crystal, glowing faintly.', 'A trail of the same purple runs off across the ice, toward the bones.'], hint: 'Go to the Crystal Garden in the Frozen Abyss' },
    { type: 'visit', lm: 'The Frozen Leviathan', say: ['The trail ends under the great skeleton.', 'The ice is thin here, and something below it is breathing. The creatures of the Abyss have felt it too.'], hint: 'Follow the trail to the Frozen Leviathan' },
    { type: 'hunt', zone: 3, n: 25, say: 'They are all coming here. Thin them before it wakes.', hint: 'Hold back the Frozen Abyss' },
    { type: 'boss', lm: 'The Frozen Leviathan', label: 'The Sleeper Beneath', kit: 'glacier', hint: 'Return to the Frozen Leviathan', say: 'The ice splits. The mitten was only ever a lure.' },
    { type: 'talk', who: 'Tam Two-Mittens', say: ['You found it! It is very cold. And very purple. I love it.', 'Auntie says to give you this. It was for the winter, but she says you have had enough winter.'], hint: 'Bring the mitten to Tam' },
  ], reward(game) { game.profile.frostCharm = true; return 'the FROST CHARM (slows and freezes wear off fast) and a new title'; } },
  { id: 'crooked', name: 'The Crooked Gate', lv: 4, zone: 0, town: 0, giver: 'Old Corvin', steps: [
    { type: 'talk', who: 'Old Corvin', say: ['Something has been tearing holes in the Fields. Purple ones. I walked into one by mistake, and I do not make mistakes.', 'There was a robed figure on the far side with a beast at heel, and they were expecting someone. Step through the next one you find and put a stop to three of them.'], hint: 'Talk to Old Corvin in Mossbrook' },
    { type: 'evil', n: 3, say: 'Find a dark teleporter out in the zones and step on it.', hint: 'Beat evil NPCs through dark teleporters' },
    { type: 'talk', who: 'Old Corvin', say: ['Three of them, and you walked back out. The holes have been quieter since.', 'One of them dropped this on my step, the day I got home. I have no use for it. You do.'], hint: 'Tell Old Corvin' },
  ], reward(game) { game.pickup({ kind: 'card', item: makeCard(pick(SUPPORT_CARDS), 6), force: true }); game.profile.coins = (game.profile.coins || 0) + 5; return 'an S rank buff card and 5 summon coins'; } },
];
SPECIES.lanternsoul = { name: 'Lantern Soul', arcana: true, sig: 'mana', trait: 'Keeper of Lamps', spell: Object.assign({}, SPECIES[ARCANA_CARDS.find(id => SPECIES[id].spell.el === 'holy')].spell, { n: 'Lantern Soul', d: 'The Wick Wraith\'s stolen light, let go all at once' }) };
const SQ_NEAR = 130, sqOf = (pr, id) => (pr.sq = pr.sq || {})[id];
const sqStep = (pr, Q) => { const S = sqOf(pr, Q.id); return S && S.step < Q.steps.length ? Q.steps[S.step] : null; };
const sqDone = (pr, id) => { const Q = SIDE_QUESTS.find(q => q.id === id), S = sqOf(pr, id); return !!S && S.step >= Q.steps.length; };
const sqSpots = (w, Q, lm) => { const L = (w.landmarks || []).filter(l => l.z === Q.zone); const named = L.filter(l => l.name === lm); return named.length ? named : L; };   // (a world without that piece: any landmark of the zone)
function sqAdvance(game, Q) {
  const pr = game.profile, S = sqOf(pr, Q.id); S.step++; S.n = 0;
  const st = sqStep(pr, Q);
  if (!st) {
    const what = Q.reward(game), gold = Math.round(1500 * (Q.zone + 1)); pr.gold = (pr.gold || 0) + gold; game.gainExp(expNeed(pr.lv || 1));
    game.toast(`★ ${Q.name} complete! ${what}, ${gold} G`, '#ffd23f');
  } else if (st.type === 'hunt' || st.type === 'evil') game.toast(st.say, '#ffe9a8');
  game.save();
}
function sqDialog(game, name, lines, then) { const m = dialogMenu(name, lines[0], null); m.pages = lines.slice(1); m.onDone = then; game.openMenu(m); }
// a townsperson: starts a quest or takes the next step (townlife.js)
function sqTalk(game, a) {
  const pr = game.profile;
  for (const Q of SIDE_QUESTS) {
    const S = sqOf(pr, Q.id);
    if (!S && Q.giver === a.label) {
      if ((pr.lv || 1) < Q.lv) { game.openDialog(a.label, `${a.line} (Come back at level ${Q.lv}: I may have need of you then.)`, null); return true; }
      pr.sq[Q.id] = { step: 0, n: 0 };
    }
    const st = sqStep(pr, Q); if (!st || st.type !== 'talk' || st.who !== a.label) continue;
    sqDialog(game, a.label, st.say, () => sqAdvance(game, Q)); return true;
  }
  return false;
}
// each world frame: reaching a landmark, and the boss rising there
function sqTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.overworld) return;
  if (pr.frostCharm && p.status) { if (p.status.slow > 700) p.status.slow = 700; if (p.status.freeze > 700) p.status.freeze = 700; }
  if (game.menu) return;
  for (const Q of SIDE_QUESTS) {
    const st = sqStep(pr, Q); if (!st || (st.type !== 'visit' && st.type !== 'boss')) continue;
    const at = sqSpots(w, Q, st.lm).find(l => Math.hypot(l.x - p.x, l.y - p.y) < SQ_NEAR); if (!at) continue;
    if (st.type === 'visit') { sqDialog(game, Q.name, st.say, () => sqAdvance(game, Q)); return; }
    if (!w.actors.some(a => a.sqBoss === Q.id && !a.dead)) { sqBoss(game, w, Q, st, at); return; }
  }
}
function sqBoss(game, w, Q, st, at) {
  const p = w.player, Z = ZONES[Q.zone], sp = Z.mobs.filter(id => D.monsters[id]).sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], o = findOpen(w, at.x, at.y), m = makeMonster(sp, Z.ranks[1], o.x, o.y);
  Object.assign(m, { boss: true, sqBoss: Q.id, heavy: true, scale: 1.8, home: { x: o.x, y: o.y } });
  m.maxHp = m.hp = Math.round(Math.max(m.maxHp * 7, p.maxHp * 5)); m.atk *= 1.4;
  giveKit(m, st.kit); m.label = st.label; w.actors.push(m);
  w.rings.push({ x: o.x, y: o.y, r: 50, t: 0, col: '#ffd27a' }); w.shake = Math.max(w.shake || 0, 6); game.toast(st.say, '#ff9a7a');
}
function sqBossKill(game, m) { const Q = SIDE_QUESTS.find(q => q.id === m.sqBoss), st = Q && sqStep(game.profile, Q); if (st && st.type === 'boss') sqAdvance(game, Q); }
function sqEvent(game, type, info) {
  if (type === 'evil') { for (const Q of SIDE_QUESTS) { const st = sqStep(game.profile, Q); if (st && st.type === 'evil' && ++sqOf(game.profile, Q.id).n >= st.n) sqAdvance(game, Q); } return; }
  if (type !== 'kill') return;
  for (const Q of SIDE_QUESTS) { const st = sqStep(game.profile, Q); if (!st || st.type !== 'hunt' || info.zone !== st.zone) continue; const S = sqOf(game.profile, Q.id); if (++S.n >= st.n) sqAdvance(game, Q); }
}
function sqTracker(game, y) {
  const pr = game.profile; if (!pr) return y;
  for (const Q of SIDE_QUESTS) {
    const st = sqStep(pr, Q); if (!st) continue; const S = sqOf(pr, Q.id);
    text(`◆ ${Q.name}`, VW - 8, y, '#8fd8ff', 7.5, 'right'); text(st.n ? `${st.hint} ${S.n}/${st.n}` : st.hint, VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22;
  }
  return y;
}

// ---------------------------------------------------------------- the hollow trees
// THE TREE FOLK: the giant trees have doors (object bank 46, frames 2 and 3), and someone lives in each: a person picked
// from the world seed. Walk in at the trunk (tentfolk.js) and they ask a small favour, a new one each day; do it and they pay 10
// summon coins, enough for a ×10 summon. pr.trees = { key: { day, kind, need, have, state } }, state 0 asked for
// nothing yet, 1 on the job, 2 paid.
const TREE_FOLK = [['101', 'Mira the Wanderer'], ['102', 'Tinker Pip'], ['106', 'Archivist Lena'], ['108', 'Granny Mae'], ['110', 'Little Rosa'], ['112', 'Ranger Faye'], ['114', 'Priestess Sera'], ['117', 'Sister Agnes'], ['118', 'Old Mariner'], ['124', 'Hermit Grumm'], ['125', 'Weaver Ilse'], ['126', 'Veteran Kord']];
const TREE_JOBS = {
  hunt:  { need: 20, ask: 'The beasts outside have been scratching at my door all night. Thin them out? Twenty should do it.', hint: n => `Defeat 20 monsters (${n}/20)` },
  chest: { need: 2, ask: 'I hear the Wilds are full of old chests. Crack open two for me and tell me what the world has been hiding.', hint: n => `Open 2 treasure chests (${n}/2)` },
  mini:  { need: 1, ask: 'Something big has been stamping about out there and my teacups keep falling. Bring down a mini boss for me.', hint: n => `Defeat a mini boss (${n}/1)` },
  cave:  { need: 1, ask: 'There is a hole in the sky again. I can hear it from in here. Go in and finish what is at the bottom of it.', hint: n => `Beat a black hole's boss (${n}/1)` },
  food:  { need: 6, ask: 'The larder is bare, and I do not go out. Six bits of food would see me through. Crops, bread, anything.', hint: () => 'Bring 6 food to the tree' },
};
const TREE_PAY = 10, treeKey = o => `${o.x}:${o.bottom}`;
function treeState(pr, key) {
  const T = pr.trees || (pr.trees = {}), today = dayNo(); let S = T[key];
  if (!S || S.day !== today) {
    const r = seededRng((WORLD_SEED ^ (today * 7919)) + key.split(':').reduce((a, b) => a * 31 + +b, 0)), kinds = Object.keys(TREE_JOBS), kind = kinds[Math.floor(r() * kinds.length)];
    S = T[key] = { day: today, kind, need: TREE_JOBS[kind].need, have: 0, state: 0 };
  }
  return S;
}
const treePerson = key => TREE_FOLK[Math.abs(key.split(':').reduce((a, b) => (a * 31 + Math.round(+b) + WORLD_SEED) | 0, 7)) % TREE_FOLK.length];
// walking in at the trunk (tentfolk.js)
function treeInteract(game, w, o) {
  const key = treeKey(o), [npc, label] = treePerson(key), f = objRec('046', o.fi);
  if (!MAPS.int_home1 || !D.npcs[npc]) return false;
  const cx = o.x + f[4] + f[2] / 2, out = findOpen(w, cx, o.bottom + 22);   // (you come back out on open ground below the door)
  enterHouse(game, { key: 'int_home1', role: 'tree', npc, label, treeKey: key, place: `${label}'s Tree`, x: out.x, y: out.y - 16 });
  return true;
}
// talking to whoever lives there (world.js townInteract)
function treeTalk(game, w, a) {
  if (a.role !== 'tree' || !w.door) return false;
  const pr = game.profile, S = treeState(pr, w.door.treeKey), J = TREE_JOBS[S.kind];
  if (S.state === 2) { game.openDialog(a.label, 'Thank you again. Come by tomorrow, I am sure to need something.', null); return true; }
  if (S.state === 0) { S.state = 1; game.openDialog(a.label, `${J.ask} I can pay in summon coins, ${TREE_PAY} of them.`, null); game.save(); return true; }
  if (S.kind === 'food' && !payFood(pr, S.need)) { game.openDialog(a.label, `Six bits of food, if you can. You are carrying ${edibleCount(pr)}.`, null); return true; }
  if (S.kind !== 'food' && S.have < S.need) { game.openDialog(a.label, `Still at it? ${J.hint(S.have)}.`, null); return true; }
  S.state = 2; pr.coins = (pr.coins || 0) + TREE_PAY; game.openDialog(a.label, `Just what I needed. Here: ${TREE_PAY} summon coins, as promised. Spend them well.`, null);
  game.toast(`★ +${TREE_PAY} summon coins: enough for a ×10 summon!`, '#ffd23f'); game.save(); return true;
}
function treeEvent(game, type, info) {
  const T = game.profile.trees; if (!T) return;
  for (const k in T) { const S = T[k]; if (S.state !== 1 || S.day !== dayNo()) continue;
    if ((S.kind === 'hunt' && type === 'kill') || (S.kind === 'mini' && type === 'kill' && info.mini) || S.kind === type) S.have = Math.min(S.need, S.have + 1); }
}
function treeTracker(game, y) {
  const T = game.profile && game.profile.trees; if (!T) return y;
  for (const k in T) { const S = T[k]; if (S.state !== 1 || S.day !== dayNo()) continue;
    const ready = S.kind !== 'food' && S.have >= S.need; text('◆ A Favour for the Tree Folk', VW - 8, y, '#8fffd0', 7.5, 'right'); text(ready ? 'Go back to the tree for your coins' : TREE_JOBS[S.kind].hint(S.have), VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22; }
  return y;
}

;
// ==== js/kibomb.js ====
'use strict';
// KI BOMB: the ultimate technique, an SSS+ Ki card that only comes to someone who has learned Ki (kiBombGrant). Hold the
// spell's key and a giant sphere gathers overhead through 4 charge levels; let go and it is hurled at the nearest foe,
// or ahead of you, and detonates. Every hit is a guaranteed critical. A level is a bigger sphere, a wider blast and far
// more damage. Knocked out of the charge, it is lost. In Ki form it charges twice as fast, and if you keep holding once it
// is full the sphere sinks into you instead: KI SURGE (chi.js). The art is assets/ki_bomb.png: row 0 gathering, row 1 the swirling
// sphere, row 2 the blast. The charge itself runs on a.cannonCharge with c.bomb set (cannonChargeTick, combat.js).
const KIB = {
  card: 'kibomb', max: 3500, min: 300, fly: 420, frame: 110, rise: 24, kiRate: 2, absorb: 1200,
  absorbWord: { at: 3500, s: 'ABSORBING KI', col: '#9fe8ff' },
  words: [{ at: 0, s: 'KI GATHERING', col: '#9fe8ff' }, { at: 1000, s: 'KI RISING', col: '#6ac8ff' }, { at: 2000, s: 'KI OVERFLOWING', col: '#ffd23f' }, { at: 3000, s: 'MAXIMUM CHARGE', col: '#ffffff' }],
  power: [1.6, 2.6, 4, 6], radius: [70, 90, 115, 150], launch: [260, 300, 340, 400],
  shout: [['KI BOMB', '#9fe8ff'], ['GREAT KI BOMB', '#bff4ff'], ['ULTIMATE KI BOMB', '#ffe08a'], ['FINAL KI BOMB', '#ffffff']],
  sheet: 'assets/ki_bomb.png', cell: 128, cellH: 120, blastW: 176, blastY: 78,
};
ARCH.ultimate = { name: 'Ultimate', pow: 1.5, mp: 60, cd: 30000, desc: 'gathers a giant sphere and hurls it' };
SPECIES.kibomb = {
  name: 'Ki Bomb', arcana: true, ki: true, sig: 'brutal', trait: 'Overflowing Ki',
  sigs: [['brutal', 'Overflowing Ki'], ['crit', 'Perfect Strike'], ['vamp', 'Life Force'], ['frenzy', 'Battle Spirit'], ['last', 'Final Resolve']],
  spell: { n: 'Ki Bomb', a: 'ultimate', el: 'lightning', fx: FX.BEAM, icon: 31, sheet: true, vfx: 'kb_charge', art: 'kb_charge', sx: 'kibomb', short: 'Hold to charge 4 levels, then hurl. Always crits.', d: 'Hold to gather a giant sphere through 4 charge levels, then hurl it. Every hit is a guaranteed critical' },
};
const kiBombLevel = ms => KIB.words.filter(s => ms >= s.at).length;
const kiBombScale = k => 0.4 + 0.6 * k;
const kiBombY = (a, k) => a.y - (a.z || 0) - KIB.rise - 48 * kiBombScale(k);
function kiBombStart(world, a, base, opts) {
  a.state = 'cast'; setAnim(a, a.kind === 'player' ? (actorAnims(a).charge ? 'charge' : 'cast') : 'attack', true); a.vx = a.vy = 0;
  const fx = { kibomb: true, owner: a, t: 0, dur: 1e9 }, dir = a.dir; world.fx.push(fx);
  if (a.kind === 'player' && a.castSlot != null) { fx.held = true; a.cannonCharge = { t: 0, slot: a.castSlot, dir, base, opts, fx, bomb: true }; a.castLen = 400; return; }
  const ms = KIB.words[1].at; a.castLen = ms + 380; fx.dur = ms + 120;
  world.timers.push({ t: ms, fn: () => fireKiBomb(world, a, dir, base, opts, ms) });
}
// sparks streaming up into the sphere while it gathers
function kiBombGather(world, a, c) {
  const k = Math.min(1, c.t / KIB.max), y = kiBombY(a, k);
  if (c.over) {   // absorbing: the sparks run the other way, down into you
    for (let i = 0; i < 3; i++) { const x0 = a.x + rand(-34, 34), y0 = y + rand(-20, 20), life = 300; world.particles.push({ x: x0, y: y0, vx: (a.x - x0) * 1000 / life, vy: (a.y - 14 - y0) * 1000 / life, t: 0, life, col: i ? '#9fe8ff' : '#ffffff', size: 2 }); }
    return;
  }
  for (let i = 0; i < 2; i++) { const x0 = a.x + rand(-90, 90), y0 = a.y + rand(-14, 24), life = 520; world.particles.push({ x: x0, y: y0, vx: (a.x - x0) * 1000 / life, vy: (y - y0) * 1000 / life, t: 0, life, col: i ? '#bfeaff' : '#ffffff', size: 2 }); }
}
// the sphere is gone, into the hero: every stat doubled until the Ki runs out
function kiAbsorb(world, a, c) {
  a.cannonCharge = null; c.fx.dur = 0; a.castLen = 420; kiSurgeStart(a);
  world.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#9fe8ff' }, { x: a.x, y: a.y, r: 110, t: -100, col: '#ffffff' });
  world.shake = Math.max(world.shake, 8); world.hitStop = Math.max(world.hitStop, 120); world.flash = { t: 0, dur: 320, col: '#dff4ff' };
  for (let n = 0; n < 60; n++) { const an = Math.random() * Math.PI * 2, sp = rand(80, 260); world.particles.push({ x: a.x, y: a.y - 14, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, t: 0, life: rand(300, 700), col: n % 3 ? '#9fe8ff' : '#ffffff', size: 2 }); }
  world.spellName = { str: 'KI ABSORBED  ALL STATS ×2', col: '#bff4ff', t: 2000, life: 2000, team: a.team, big: true, cannon: 1, kanji: '気吸収' };
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
function fireKiBomb(world, a, dir, base, opts, ms) {
  if (a.dead) return;
  const L = kiBombLevel(ms), k = Math.min(1, ms / KIB.max), foe = nearestEnemy(world, a, 230), [dx, dy] = DV[dir];
  const to = foe ? { x: foe.x, y: foe.y } : { x: a.x + dx * 150, y: a.y + dy * 110 };
  a.dir = foe ? dirTo(foe.x - a.x, foe.y - a.y) : dir; a.state = 'cast'; setAnim(a, 'cast', true); a.castLen = 380;
  world.fx.push({ kibombfly: true, x0: a.x, y0: kiBombY(a, k), x1: to.x, y1: to.y, s: kiBombScale(k), t: 0, dur: KIB.fly });
  world.timers.push({ t: KIB.fly, fn: () => kiBombBlast(world, a, to.x, to.y, L, base, opts) });
}
function kiBombBlast(world, a, x, y, L, base, opts) {
  const i = L - 1, R = KIB.radius[i], [str, col] = KIB.shout[i], life = 1500 + L * 150;
  strike(world, a, x, y, R, 0, opts({ base: base * KIB.power[i] * (a.kiBombUp || 1), critBonus: 100, launch: KIB.launch[i], pop: 300, push: 200 }));
  world.fx.push({ kiblast: true, x, y, s: R / 83, t: 0, dur: KIB.frame * 6 });
  for (let n = 0; n < 40 + L * 15; n++) { const an = Math.random() * Math.PI * 2, sp = rand(60, 200 + L * 40); world.particles.push({ x, y: y - 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.55 - 40, t: 0, life: rand(300, 700), col: n % 3 ? '#bfeaff' : '#ffffff', size: 2 }); }
  world.rings.push({ x, y, r: R, t: 0, col: '#bfeaff' }); world.rings.push({ x, y, r: R * 0.6, t: 0, col: '#ffffff' });
  world.shake = Math.max(world.shake, 6 + L * 2); world.hitStop = Math.max(world.hitStop, 80 + L * 30);
  world.flash = { t: 0, dur: 220 + L * 60, col: '#dff4ff' };
  world.spellName = { str, col, t: life, life, team: a.team, big: a.kind === 'player', cannon: a.kind === 'player' ? L / 4 : 0, kanji: '気弾' };   // (drawn by drawCannonShout, hud.js)
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
function drawKiBomb(f) {
  const im = img(KIB.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const C = KIB.cell, H = KIB.cellH, blit = (row, fr, x, y, s) => ctx.drawImage(im, fr * C, row * H, C, H, Math.round(x - C * s / 2), Math.round(y - H * s / 2), Math.round(C * s), Math.round(H * s));
  const sm = ctx.imageSmoothingEnabled; ctx.save(); ctx.imageSmoothingEnabled = false;
  if (f.kibomb) {
    const a = f.owner, held = a.cannonCharge, k = held ? Math.min(1, held.t / KIB.max) : Math.min(1, f.t / KIB.words[1].at), q = held && held.over ? (held.over / KIB.absorb) ** 2 : 0, s = kiBombScale(k) * (1 - q * 0.85), y0 = kiBombY(a, k), y = y0 + (a.y - (a.z || 0) - 14 - y0) * q, n = Math.floor(k * 14);
    if (n < 8) blit(0, n, a.x, y, s * 1.33); else blit(1, Math.floor(f.t / 80) % 8, a.x, y, s);
  } else if (f.kibombfly) {
    const q = f.t / f.dur; blit(1, Math.floor(f.t / 60) % 8, f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - 8 - f.y0) * q * q, f.s);
  } else {
    const W = KIB.blastW, fr = Math.min(5, Math.floor(f.t / KIB.frame));
    ctx.drawImage(im, fr * W, 2 * H, W, H, Math.round(f.x - W * f.s / 2), Math.round(f.y - KIB.blastY * f.s), Math.round(W * f.s), Math.round(H * f.s));
  }
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
}
// the card itself comes with learning Ki. It is a technique you know, not a thing you own: if it is ever discarded it returns
function kiBombGrant(game) {
  const pr = game.profile, has = c => c.sp === KIB.card; if (!pr.chi || pr.cards.some(has) || ((pr.storage || {}).cards || []).some(has)) return;
  const first = !pr.kiBomb, c = makeCard(KIB.card, 9); pr.kiBomb = 1;
  game.pickup({ kind: 'card', item: c, force: true });
  if (first) game.toast('Ki flows through you: you learned the ultimate KI BOMB card!', '#9fe8ff');
}

;
// ==== js/pachinko.js ====
'use strict';
// THE PACHINKO SUMMON: every summon plays out on the big screen of a premium machine (cabinet.js). In order: DARK, the best
// card as a black silhouette rimmed with light; REELS, three huge reels that always land on the best rank pulled, with a
// REACH (リーチ) from rank A up, the last reel crawling while the cabinet strobes; BLANK, the screen dies for a beat and you see
// the pins and glass; BURST, a rainbow explosion of crystal and a giant kanji; then FEVER, the card itself in huge close-up.
// The balls are simulated (pachinkoTick) and live on the menu as m.pk; the timing comes from PACHI.
const PACHI = {
  screen: { x: 74, y: 32, w: 492, h: 240, r: 14 }, field: { x: 74, y: 32, w: 492, h: 240 },
  pinDX: 30, pinDY: 24, pinTop: 44, pinR: 2, ball: 3.5, gravity: 640, bounce: 0.55, maxBalls: 150, spawn: 90,
  start: 1100, stops: [1900, 2900, 2400], reachStop: 4300, reachFrom: 5, spin: 0.018, ease: 260, reachEase: 1500, blank: 420, kanjiIn: 180,
  hold: 3000, holdBig: 3800, bigFrom: 6, floodFor: 900, reelW: 136, reelH: 196, reelGap: 14, shards: 70,
};
// what the machine calls your pull: [kanji, the word before FEVER]
const pachiTitle = best => best >= 9 ? ['神当たり', 'GOD'] : best >= 8 ? ['超大当たり', 'MEGA'] : best >= PACHI.bigFrom ? ['大当たり', 'SUPER'] : best >= PACHI.reachFrom ? ['大当たり', 'BIG'] : ['当たり', 'LUCKY'];
// THE FEVER SCREEN: the jackpot takes over the whole machine. Rainbow rays and chrome bars blast out from the centre, the
// best card you pulled stands huge in the middle, and giant 3D block letters slam in one by one in front of it: gold for a
// LUCKY FEVER, rainbow from BIG up. The lettering is Dela Gothic One (free, SIL Open Font License, assets/DelaGothicOne.ttf).
const FEVER = { in: 1500, font: '"Dela Gothic One", Impact, sans-serif', cy: 138, rays: 28, bars: 26, sparks: 26, word: 62, kanji: 40, wordY: 232, kanjiY: 60, bigKanji: 104, pop: 170, gap: 55, depth: 12, maxW: 600, rainbowFrom: 5, art: 236 };
try { const f = new FontFace('Dela Gothic One', 'url(assets/DelaGothicOne.ttf)'); f.load().then(x => document.fonts.add(x)).catch(() => {}); } catch (e) {}
const PACHI_PINS = (() => {
  const P = PACHI, F = P.field, rows = [];
  for (let r = 0, y = P.pinTop; y < F.y + F.h - 8; r++, y += P.pinDY) { const row = []; for (let x = F.x + 12 + (r % 2 ? P.pinDX / 2 : 0); x < F.x + F.w - 8; x += P.pinDX) row.push({ x, y }); rows.push(row); }
  return rows;
})();
function pachinkoStart(m) {
  const P = PACHI; m.reelCards = null; m.reach = m.best >= P.reachFrom; m.jack = m.reach ? P.reachStop : P.stops[1];
  m.intro = m.jack + (m.best >= P.bigFrom ? P.holdBig : P.hold);
  m.pk = { balls: [], spawn: 0, jacked: 0, ticked: -99 };
}
// where a reel is on its strip at time t: it runs at a steady speed, eases off, and lands exactly on the rank pulled
function pachiReel(m, i, t) {
  const P = PACHI, last = i === 1 && m.reach, T = last ? P.reachStop : P.stops[i], D = last ? P.reachEase : P.ease, r = T - Math.max(t, P.start);
  return m.best - (r <= 0 ? 0 : r < D ? P.spin * r * r / (2 * D) : P.spin * D / 2 + P.spin * (r - D));
}
// the cards the three reels land on: a single pull's card on all three, else the three best pulled (best in the middle)
function pachiTargets(m) {
  if (m.reelCards) return m.reelCards;
  const R = (m.results || []).slice().sort((a, b) => b.tier - a.tier), c0 = R[0] || { sp: SPECIES_IDS[0], tier: m.best || 0 };
  return (m.reelCards = R.length < 3 ? [c0, c0, c0] : [R[1], R[0], R[2]]);
}
function pachiBall(k, x, y, vx, vy) { if (k.balls.length < PACHI.maxBalls) k.balls.push({ x, y, vx, vy }); }
function pachinkoTick(m, dt) {
  const P = PACHI, k = m.pk, F = P.field, was = m.t - dt, pass = at => was < at && m.t >= at, snd = typeof SFX !== 'undefined' ? SFX : null, s = Math.min(dt, 33) / 1000;
  // each reel's stop sound is told which reel it is (its side in stereo) and how many reels landed before it (its note
  // climbs C, E, G), for the music-box sounds in sfx.js (2026-12-05)
  const stopAt = P.stops.map((st, i) => m.reach && i === 1 ? P.reachStop : st);
  stopAt.forEach((at, i) => { if (pass(at) && snd) snd.reelStop(i, stopAt.filter(b => b < at).length); });
  if (pass(P.stops[2]) && m.reach && snd) snd.reach();
  if (m.t >= P.start && m.t < m.jack && snd) { const p = Math.floor(pachiReel(m, 1, m.t)); if (p !== k.ticked) { k.ticked = p; snd.reelTick(p); } }
  if (m.t >= m.jack && !k.jacked) k.jacked = m.jack;
  if (pass(m.jack + P.blank) && snd) snd.jackpot(m.best >= P.bigFrom);
  const flooding = k.jacked && m.t < m.intro + P.floodFor;   // the balls: a few in the blank beat, then the flood
  k.spawn -= dt;
  if (k.spawn <= 0 && flooding) {
    const big = m.t > m.jack + P.blank; k.spawn = big ? P.spawn / 3 : P.spawn;
    for (let i = 0, n = big ? 2 + Math.floor(m.best / 3) : 1; i < n; i++) pachiBall(k, F.x + 14 + Math.random() * (F.w - 28), F.y + 4, rand(-40, 40), rand(0, 60));
  }
  for (const b of k.balls) {
    b.vy += P.gravity * s; b.x += b.vx * s; b.y += b.vy * s;
    if (b.x < F.x + 6) { b.x = F.x + 6; b.vx = Math.abs(b.vx) * P.bounce; } else if (b.x > F.x + F.w - 6) { b.x = F.x + F.w - 6; b.vx = -Math.abs(b.vx) * P.bounce; }
    const row = PACHI_PINS[Math.round((b.y - P.pinTop) / P.pinDY)] || [], reach = P.ball + P.pinR;
    for (const q of row) {
      const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy); if (d >= reach || d === 0) continue;
      const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny; b.x = q.x + nx * reach; b.y = q.y + ny * reach;
      if (vn < 0) { b.vx -= (1 + P.bounce) * vn * nx; b.vy -= (1 + P.bounce) * vn * ny; b.vx += rand(-14, 14); if (snd) snd.pin(); }
    }
    if (b.y > F.y + F.h) b.gone = true;
  }
  k.balls = k.balls.filter(b => !b.gone);
}
// a silver ball, drawn once and stamped
const pachiBallArt = (() => { let c = null; return () => {
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), rg = g.createRadialGradient(6, 5, 0.6, 8, 8, 8);
  rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.35, '#d8dee8'); rg.addColorStop(0.75, '#7c8698'); rg.addColorStop(1, '#2a303c');
  g.fillStyle = rg; g.beginPath(); g.arc(8, 8, 7.6, 0, Math.PI * 2); g.fill(); return c;
}; })();
// the camera: leans in on the REACH, slams on the burst, shakes, and settles for the FEVER
function pachinkoCamera(m, now) {
  const P = PACHI, k = m.pk, age = k.jacked ? m.t - k.jacked - P.blank : -9999, reach = m.reach && !k.jacked ? Math.min(1, Math.max(0, (m.t - P.stops[2]) / 900)) : 0, z = age >= 0 ? 1 + 0.12 * Math.max(0, 1 - age / 300) : 1 + 0.07 * reach;
  const amp = age < 0 ? reach * 1.2 : (m.best >= P.bigFrom ? 11 : 7) * Math.max(0, 1 - age / 1000), cx = VW / 2, cy = VH * 0.42;
  ctx.translate(cx + Math.sin(now / 23) * amp, cy + Math.cos(now / 19) * amp); ctx.scale(z, z); ctx.translate(-cx, -cy);
}
function drawPachinko(game, m, now) {
  const P = PACHI, S = P.screen, k = m.pk, age = k.jacked ? m.t - k.jacked : -1, hit = age >= 0, L = cabLight(m, now), burst = age - P.blank, pr = game.profile;
  ctx.fillStyle = '#08040e'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); clipScreen();
  if (!hit && m.t < P.start) drawSilhouette(m, now, m.t / P.start, 1);
  else if (!hit) drawBigReels(m, now);
  else if (burst < 0) drawBlankBoard(m, now);
  else if (age < FEVER.in) drawBurst(m, now, burst);
  else drawFeverScreen(m, now, age);
  ctx.restore();
  drawCabinetFrame(L, now);
  drawCabinetTray(L, now);
  if (!(hit && age >= P.blank)) drawLogoPlate('SUMMONING SHRINE', now);
  summonTokens(pr.coins || 0, now, true);
  ledPlate(420, 312, 86, 24, pr.coins || 0, now);
  if (m.reach && !hit && m.t > P.stops[2]) { const s = 1 + 0.07 * Math.sin(now / 60); ctx.save(); ctx.translate(VW / 2, 56); ctx.scale(s, s); feverWord('リーチ!', 0, 0, 34, 9999, 0, true, now); ctx.restore(); }
  if (hit && burst >= 0) drawJackpotWords(m, now, age, burst);
  if (hit && burst >= 0 && burst < 240) { ctx.fillStyle = `rgba(255,255,255,${1 - burst / 240})`; ctx.fillRect(-20, -20, VW + 40, VH + 40); }
  if (m.t < m.intro) text('Click to skip', 92, VH - 16, `rgba(255,255,255,${0.6 + 0.3 * Math.sin(now / 250)})`, 8);
}
// DARK: the best card as a black shape, rimmed with light, swelling toward you
function drawSilhouette(m, now, q, a) {
  const S = PACHI.screen, cx = VW / 2, cy = S.y + S.h / 2 + 6, c = m.results.find(x => x.tier === m.best) || m.results[0], D = 250 + q * 60, F = CASINO.fx, pulse = 0.7 + 0.3 * Math.sin(now / 120);
  const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 300); bg.addColorStop(0, '#3a1a70'); bg.addColorStop(1, '#06030e'); ctx.fillStyle = bg; ctx.fillRect(S.x, S.y, S.w, S.h);
  casinoFx(F.star9, F.violet, cx, cy, D * 1.5, now / 2400, pulse); drawMagicCircle(cx, cy, 104, now / 700, 0.5 * a, false);
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha *= a; ctx.filter = `brightness(0) drop-shadow(0 0 2px #e0d0ff) drop-shadow(0 0 7px rgba(150,90,255,${pulse}))`; monsterPreview(c.sp, -D / 2, -D / 2, D, D, c.tier, now, 'idle', 3); ctx.restore();
  for (let i = 0; i < 26; i++) { const t = ((now / 900) + i * 0.137) % 1, x = S.x + (i * 151) % S.w; ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8; ctx.fillStyle = i % 3 ? '#c8a0ff' : '#ffffff'; ctx.fillRect(x, S.y + S.h - t * S.h, 1.8, 7); } ctx.globalAlpha = 1;
}
// REELS: three huge drums filling the screen, with speed behind them
function drawBigReels(m, now) {
  const P = PACHI, S = P.screen, cy = S.y + S.h / 2 + 8, x0 = VW / 2 - (P.reelW * 3 + P.reelGap * 2) / 2, reaching = m.reach && m.t > P.stops[2], red = reaching && Math.floor(now / 110) % 2;
  const bg = ctx.createRadialGradient(VW / 2, cy, 40, VW / 2, cy, 320); bg.addColorStop(0, reaching ? (red ? '#c01830' : '#0ca078') : '#2a2a90'); bg.addColorStop(1, '#040410'); ctx.fillStyle = bg; ctx.fillRect(S.x, S.y, S.w, S.h);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = reaching ? (red ? 'rgba(255,90,110,0.16)' : 'rgba(90,255,200,0.16)') : 'rgba(120,150,255,0.13)'; for (let i = 0, n = 20, sp = now / (reaching ? 240 : 800); i < n; i++) { const a0 = sp + i / n * Math.PI * 2, w = 0.1; ctx.beginPath(); ctx.moveTo(VW / 2, cy); ctx.lineTo(VW / 2 + Math.cos(a0 - w) * 460, cy + Math.sin(a0 - w) * 460); ctx.lineTo(VW / 2 + Math.cos(a0 + w) * 460, cy + Math.sin(a0 + w) * 460); ctx.fill(); } ctx.restore();
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * (P.reelW + P.reelGap), y = cy - P.reelH / 2, pos = pachiReel(m, i, m.t), stopped = m.t >= (i === 1 && m.reach ? P.reachStop : P.stops[i]);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 8 * RES; ctx.fillStyle = '#c8d0de'; rrect(ctx, x - 3, y - 3, P.reelW + 6, P.reelH + 6, 9); ctx.fill(); ctx.restore();
    const bg2 = ctx.createLinearGradient(0, y, 0, y + P.reelH); bg2.addColorStop(0, '#6a6e7c'); bg2.addColorStop(0.5, '#ffffff'); bg2.addColorStop(1, '#6a6e7c');
    ctx.save(); ctx.fillStyle = bg2; rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.fill(); rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.clip();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    // (2026-11-20, the user: "its the same 3 slots regardless of card obtained": the reels showed rank letters and always landed on three of
    // the same; now each spins through monster cards and lands on a card you really pulled: a single summon's card on all three,
    // a x10's three best. Its rank shows under the reel once it stops.)
    const tgt = pachiTargets(m)[i];
    for (let n = Math.floor(pos) - 1; n <= Math.floor(pos) + 2; n++) {
      const sy = cy + (pos - n) * P.reelH * 0.74; if (Math.abs(sy - cy) > P.reelH) continue;
      const land = n === Math.round(m.best), sp = land ? tgt.sp : SPECIES_IDS[Math.abs((n * 7919 + i * 104729) % SPECIES_IDS.length)], A = P.reelW - 22;
      ctx.save(); monsterPreview(sp, x + 11, sy - A / 2, A, A, land ? tgt.tier : 0, now, 'idle', 3); ctx.restore();
      if (!stopped && (i !== 1 || !m.reach || m.t < P.reachStop - P.reachEase)) { ctx.fillStyle = 'rgba(240,244,250,0.5)'; ctx.fillRect(x, sy - A / 2, P.reelW, A); }
    }
    if (stopped) { const str = RANKS[tgt.tier], sz = 22; ctx.font = `${sz}px ${FEVER.font}`; ctx.strokeStyle = '#10040c'; ctx.lineWidth = sz * 0.16; ctx.strokeText(str, x + P.reelW / 2, y + P.reelH - 18); ctx.fillStyle = rankColor(tgt.tier, now); ctx.fillText(str, x + P.reelW / 2, y + P.reelH - 18); }
    const drum = ctx.createLinearGradient(0, y, 0, y + P.reelH); drum.addColorStop(0, 'rgba(0,0,0,0.8)'); drum.addColorStop(0.26, 'rgba(0,0,0,0)'); drum.addColorStop(0.74, 'rgba(0,0,0,0)'); drum.addColorStop(1, 'rgba(0,0,0,0.8)'); ctx.fillStyle = drum; ctx.fillRect(x, y, P.reelW, P.reelH);
    ctx.restore();
    if (stopped) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; rrect(ctx, x, y, P.reelW, P.reelH, 7); ctx.stroke(); }
    if (reaching && i === 1) { ctx.strokeStyle = red ? '#ffffff' : '#ff2030'; ctx.lineWidth = 4; rrect(ctx, x - 2, y - 2, P.reelW + 4, P.reelH + 4, 8); ctx.stroke(); }
  }
}
// BLANK: the picture dies. For a beat you are looking at the board itself through the glass
function drawBlankBoard(m, now) {
  const P = PACHI, S = P.screen, im = img(CASINO.hall); ctx.fillStyle = '#04030a'; ctx.fillRect(S.x, S.y, S.w, S.h);
  if (im && im.complete && im.naturalWidth) { ctx.globalAlpha = 0.28; ctx.drawImage(im, S.x, S.y, S.w, S.h); ctx.globalAlpha = 1; }   // the room reflected in the glass
  for (const row of PACHI_PINS) for (const q of row) { ctx.fillStyle = '#b8862a'; ctx.beginPath(); ctx.arc(q.x, q.y, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.arc(q.x - 0.5, q.y - 0.5, 0.7, 0, Math.PI * 2); ctx.fill(); }
  const art = pachiBallArt(), r = P.ball; for (const b of m.pk.balls) ctx.drawImage(art, b.x - r, b.y - r, r * 2, r * 2);
}
function feverRays(cx, cy, now, n, light) {
  for (let i = 0; i < n; i++) { const a0 = now / 1100 + i / n * Math.PI * 2, w = Math.PI / n * (i % 2 ? 0.7 : 1.2), R = 520; ctx.fillStyle = `hsl(${(i * 47 + now / 6) % 360},100%,${(i % 2 ? 62 : 48) * light}%)`; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0 - w) * R, cy + Math.sin(a0 - w) * R); ctx.lineTo(cx + Math.cos(a0 + w) * R, cy + Math.sin(a0 + w) * R); ctx.fill(); }
}
// BURST: crystal shards of every colour exploding out of the screen
function drawBurst(m, now, burst) {
  const P = PACHI, S = P.screen, V = FEVER, cx = VW / 2, cy = S.y + S.h / 2, F = CASINO.fx, r = rng(11), q = Math.min(1, burst / 700), e = 1 - Math.pow(1 - q, 3);
  ctx.fillStyle = '#2a0a5a'; ctx.fillRect(S.x, S.y, S.w, S.h); feverRays(cx, cy, now, V.rays, 0.9);
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260); glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.5, 'rgba(255,250,220,0.6)'); glow.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = glow; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < P.shards; i++) { const an = r() * Math.PI * 2, d = 30 + e * (120 + r() * 340), s = 8 + r() * 30, rot = an + r() * 6 + now / 300, x = cx + Math.cos(an) * d, y = cy + Math.sin(an) * d * 0.75; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = `hsl(${(i * 37 + now / 5) % 360},100%,${55 + r() * 30}%)`; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.55, 0); ctx.lineTo(0, s * 0.8); ctx.lineTo(-s * 0.55, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  casinoFx(F.star9, F.white, cx, cy, 420 * e + 100, now / 800, 1 - q * 0.6); casinoFx(F.ring, F.white, cx, cy, 700 * e, 0, 1 - q);
}
// FEVER: the card itself, huge and bright, in the wheel of light
function drawFeverScreen(m, now, age) {
  const V = FEVER, S = PACHI.screen, t = age - V.in, cx = VW / 2, cy = V.cy, c = m.results.find(x => x.tier === m.best) || m.results[0];
  ctx.fillStyle = '#3a0a5a'; ctx.fillRect(S.x, S.y, S.w, S.h); feverRays(cx, cy, now, V.rays, 1);
  const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 200); glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.45, 'rgba(255,245,200,0.85)'); glow.addColorStop(1, 'rgba(255,240,180,0)'); ctx.fillStyle = glow; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let i = 0; i < V.bars; i++) {   // chrome bars blasting outward
    const q = ((now / 700) + i * 0.137) % 1, an = i * 2.39996, d = 40 + q * q * 420, len = 16 + q * 46, th = 2 + q * 5, x0 = cx + Math.cos(an) * d, y0 = cy + Math.sin(an) * d, x1 = cx + Math.cos(an) * (d + len), y1 = cy + Math.sin(an) * (d + len);
    ctx.lineCap = 'round'; ctx.strokeStyle = '#3a4252'; ctx.lineWidth = th + 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    const g = ctx.createLinearGradient(x0 - th, y0 - th, x0 + th, y0 + th); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#aab4c6'); g.addColorStop(1, '#f0f4fa'); ctx.strokeStyle = g; ctx.lineWidth = th; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  drawMagicCircle(cx, cy, 122, now / 400, 1, true, false);
  const art = pachiBallArt(); m.pk.balls.forEach((b, i) => { if (i % 3) ctx.drawImage(art, b.x - 4, b.y - 4, 8, 8); else casinoCoin(b.x, b.y, 15, now + i * 41); });   // balls and gold coins pouring down
  const pop = Math.min(1, t / 240), e = 1 - Math.pow(1 - pop, 3), sc = (1.9 - 0.9 * e) * (1 + 0.035 * Math.sin(now / 90)), D = V.art;
  ctx.save(); ctx.translate(cx, cy + 6); ctx.scale(sc, sc); monsterPreview(c.sp, -D / 2, -D / 2, D, D, c.tier, now, 'idle', 3); ctx.restore();
  for (let i = 0; i < V.sparks; i++) { const q = ((now / 520) + i * 0.29) % 1; casinoFx(CASINO.fx.star7, CASINO.fx.white, S.x + (i * 151.7) % S.w, S.y + (i * 97.3) % S.h, 44 * Math.sin(q * Math.PI), q, 1); }
}
// the words sit in front of the frame, so they burst out of the screen
function drawJackpotWords(m, now, age, burst) {
  const V = FEVER, P = PACHI, cx = VW / 2, cy = P.screen.y + P.screen.h / 2, [kanji, word] = pachiTitle(m.best), rainbow = m.best >= V.rainbowFrom, fade = Math.min(1, (m.intro + 200 - m.t) / 250);
  ctx.save(); ctx.globalAlpha = Math.max(0, fade);
  if (age < V.in) {   // the kanji fills the screen, gold and enormous
    ctx.font = `${V.bigKanji}px ${V.font}`; const fit = Math.min(1, 500 / ctx.measureText(kanji).width), hb = burst - P.kanjiIn; if (hb > 0) feverWord(kanji, cx, cy, V.bigKanji * fit, hb * 1.6, 0, false, now);
  } else {
    const t = age - V.in; ctx.font = `${V.word}px ${V.font}`;
    const w1 = ctx.measureText(word).width, w2 = ctx.measureText('FEVER').width, gap = V.word * 0.35, fit = Math.min(1, V.maxW / (w1 + w2 + gap)), size = V.word * fit, total = (w1 + w2 + gap) * fit;
    feverWord(kanji, cx, V.kanjiY, V.kanji, 9999, 0, rainbow, now);
    feverWord(word, cx - total / 2 + w1 * fit / 2, V.wordY, size, t - 120, -0.08, rainbow, now);
    feverWord('FEVER', cx + total / 2 - w2 * fit / 2, V.wordY - 4, size * 1.08, t - 120 - word.length * V.gap, 0.05, rainbow, now);
  }
  ctx.restore();
}
// one word of giant 3D block letters, each slamming in after the last: a dark outline, gold sides, then the bright face
function feverWord(str, x, y, size, t, tilt, rainbow, now) {
  const V = FEVER, D = V.depth * size / V.word, chars = [...str];
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `${size}px ${V.font}`;
  const widths = chars.map(ch => ctx.measureText(ch).width), W = widths.reduce((a, b) => a + b, 0); let lx = -W / 2;
  chars.forEach((ch, i) => {
    const w = widths[i], at = lx + w / 2; lx += w;
    const p = Math.min(1, (t - i * V.gap) / V.pop); if (p <= 0) return;
    const e = 1 - Math.pow(1 - p, 3), u = (at / (W / 2 || 1)), sc = (2.6 - 1.6 * e) * (1 + Math.abs(u) * 0.12), bob = Math.sin(now / 130 + i * 0.9) * 1.6 + Math.abs(u) * -5;
    ctx.save(); ctx.translate(at, bob); ctx.rotate(u * 0.05); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, p * 2);
    ctx.strokeStyle = '#10040c'; ctx.lineWidth = size * 0.11; ctx.strokeText(ch, D * 0.6, D);
    for (let d = D; d >= 1; d -= 1) { ctx.fillStyle = `hsl(${36 + (d / D) * 8},100%,${58 - (d / D) * 40}%)`; ctx.fillText(ch, d * 0.6, d); }
    const g = ctx.createLinearGradient(-w / 2, -size / 2, w / 2, size / 2);
    if (rainbow) for (let n = 0; n <= 6; n++) g.addColorStop(n / 6, `hsl(${(now / 5 + i * 34 + n * 58) % 360},100%,58%)`);
    else { g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffc21f'); g.addColorStop(1, '#ff8a10'); }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.05; ctx.strokeText(ch, 0, 0); ctx.fillStyle = g; ctx.fillText(ch, 0, 0);
    const gloss = ctx.createLinearGradient(0, -size / 2, 0, size * 0.05); gloss.addColorStop(0, 'rgba(255,255,255,0.75)'); gloss.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gloss; ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

;
// ==== js/casino.js ====
'use strict';
// THE CASINO SHRINE: the Summoning Shrine as a grand casino hall. The magic circle is still the heart of it, now a great
// gold-rimmed prize wheel of the ten ranks with runes, a hexagram and a pentagram of light turning inside, sweeps of light
// racing round it and bulbs chasing round its rim. It spins up when you hover a summon button (m.ang, updateGacha). The same
// circle turns behind the pachinko screen and the FEVER winner. The paytable shows the true drop rates (GACHA_RATES).
// Art: glows from Kenney's Particle Pack (CC0), the coin from "3D Spinning Gold
// Coin Sprite" on OpenGameArt (CC0), the hall generated with Pollinations (flux), behind everything and dimmed.
const CASINO = {
  circle: { x: VW / 2, y: 196, r: 112, tilt: 0.42 }, deck: { w: 58, h: 80, y: 104 }, pillars: 8, pillarH: 104, orbit: 12, parallax: { hall: 12, wheel: 4, deck: 8 },
  table: { x: 84, y: 40, w: 104, h: 216, top: 29, row: 18.6 }, record: { x: 452, y: 40, w: 104, h: 100 },
  spots: [[120, 900, 0.35], [320, 1300, -0.28], [520, 1100, 0.3]], hall: 'assets/casino_hall.jpg',
  fx: { sheet: 'assets/casino_fx.png', cell: 128, star7: 0, star8: 1, star9: 2, ring: 3, light: 4, magic: 5, twirl1: 6, twirl2: 7, spark: 8, white: 0, gold: 1, violet: 2 },
  stack: { w: 28, h: 38, step: 1.1 }, stacks: [[32, 350, 11, -0.14], [68, 350, 7, 0.1], [104, 350, 4, -0.05], [536, 350, 4, 0.05], [572, 350, 7, -0.1], [608, 350, 11, 0.14]],   // [x, foot, cards, lean]
  coin: { sheet: 'assets/coins.png', w: 32, h: 32, frames: 8, ms: 80 },   // the Z summon coin, spinning
  wall: { rows: 3, per: 10, w: 44, h: 64, gap: 10, top: 40, rowGap: 12, ms: [38, 30, 44], dim: 0.55, wait: 700 }, rain: 16, glints: 7,
};
// one glow from the sheet, added as light
function casinoFx(i, tint, x, y, size, rot = 0, a = 1) {
  const F = CASINO.fx, im = img(F.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(im, i * F.cell, tint * F.cell, F.cell, F.cell, -size / 2, -size / 2, size, size); ctx.restore();
}
function casinoCoin(x, y, size, now) {
  const C = CASINO.coin, im = img(C.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.drawImage(im, (Math.floor(now / C.ms) % C.frames) * C.w, 0, C.w, C.h, x - size / 2, y - size / 2, size, size);
}
// the wheel: pass the turn it is at, its strength (0-1), and whether it is the full wheel or only the circle of light
function drawMagicCircle(cx, cy, R, ang, a = 1, wheel = true, plate = true) {
  const F = CASINO.fx, n = RANKS.length, seg = Math.PI * 2 / n, ring = 22, inner = R - ring, ring2 = inner - 8, now = performance.now();
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha *= a;
  if (wheel) { casinoFx(F.ring, F.violet, 0, 0, R * 3.1, 0, 0.9); casinoFx(F.light, F.gold, 0, 0, R * 2.9, ang * 0.5, 0.45); }
  if (wheel) {
    if (plate) { const disc = ctx.createRadialGradient(0, 0, 8, 0, 0, inner); disc.addColorStop(0, '#2a1450'); disc.addColorStop(1, '#08020f'); ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.fill(); }
    ctx.save(); ctx.rotate(ang);
    for (let i = 0; i < n; i++) {   // a slice for each rank, deep at the hub and bright at the rim
      const col = rankSolid(i), g = ctx.createRadialGradient(0, 0, inner, 0, 0, R); g.addColorStop(0, shadeOf(col)); g.addColorStop(1, col); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, R, i * seg, (i + 1) * seg); ctx.arc(0, 0, inner, (i + 1) * seg, i * seg, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(Math.cos(i * seg) * inner, Math.sin(i * seg) * inner); ctx.lineTo(Math.cos(i * seg) * R, Math.sin(i * seg) * R); ctx.stroke();
      ctx.save(); ctx.rotate((i + 0.5) * seg + Math.PI / 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${RANKS[i].length > 2 ? 8 : 11}px ${FEVER.font}`; ctx.lineJoin = 'round'; ctx.strokeStyle = '#120414'; ctx.lineWidth = 2.5; ctx.strokeText(RANKS[i], 0, -(R - ring / 2)); ctx.fillStyle = '#ffffff'; ctx.fillText(RANKS[i], 0, -(R - ring / 2)); ctx.restore();
    }
    ctx.restore();
    const gold = ctx.createConicGradient(ang * 0.3, 0, 0); ['#fff6c8', '#c8861a', '#fff0b8', '#8a4a08', '#fff6c8', '#c8861a', '#fff6c8'].forEach((c, i) => gold.addColorStop(i / 6, c));
    ctx.strokeStyle = gold; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, R + 3, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.stroke();
  }
  // the magic: a ring of runes, a hexagram and a pentagram of light, turning the other way
  casinoFx(F.magic, F.violet, 0, 0, ring2 * 2.3, -ang * 0.9, 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, ring2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e0d0ff'; for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2 - ang * 1.4; ctx.fillRect(Math.cos(an) * (ring2 - 5) - 1.5, Math.sin(an) * (ring2 - 5) - 1.5, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  ctx.strokeStyle = '#b48aff'; ctx.lineWidth = 1.6;
  for (const off of [0, Math.PI / 3]) { ctx.beginPath(); for (let i = 0; i <= 3; i++) { const an = off - ang * 0.7 + i * Math.PI * 2 / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * (ring2 - 12), Math.sin(an) * (ring2 - 12)); } ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';
  if (wheel) { casinoFx(F.twirl1, F.gold, 0, 0, R * 2.5, now / 420, 0.95); casinoFx(F.twirl2, F.white, 0, 0, R * 2.3, -now / 640, 0.5); }   // sweeps of light racing round it
  if (wheel) {
    for (let i = 0; i < 40; i++) { const an = i / 40 * Math.PI * 2, on = (i + Math.floor(now / 70)) % 4 === 0; ctx.fillStyle = on ? '#fffbe0' : '#6a3a0c'; ctx.beginPath(); ctx.arc(Math.cos(an) * (R + 3), Math.sin(an) * (R + 3), on ? 2.3 : 1.5, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < CASINO.glints; i++) { const q = ((now / 1100) + i * 0.37) % 1, an = i * 2.39996; casinoFx(F.star8, F.white, Math.cos(an) * (R + 3), Math.sin(an) * (R + 3), 34 * Math.sin(q * Math.PI), q, 1); }   // glints off the gold
    const pg = ctx.createLinearGradient(0, -R - 14, 0, -R + 10); pg.addColorStop(0, '#fff6c8'); pg.addColorStop(1, '#c8861a'); ctx.fillStyle = pg; ctx.strokeStyle = '#3a1404'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -R + 11); ctx.lineTo(-9, -R - 12); ctx.lineTo(9, -R - 12); ctx.closePath(); ctx.fill(); ctx.stroke();   // the pointer
  }
  ctx.restore();
}
const casinoMouse = () => Math.max(-1, Math.min(1, (mouse.x - VW / 2) / (VW / 2)));
// behind the wheel, a wall of cards scrolling past: three rows of real cards (every rank), the middle row running the other
// way, dimmed so the wheel stands out. Each row is drawn once onto the main canvas, copied into a strip and then just slid
// along (CASINO_WALL); until the card art has loaded the rows are card backs.
// PHONE LAG FIX (2026-11-28): the three rows were drawn in one frame, 30 cards at once, and most of the wall's cards are variants,
// whose coloured sheets (morecards.js tintedBank, three palettes each) were all made on the spot: the big hitch a moment after
// the Summoning Shrine opened. Now one row is drawn per frame, a variant on it is drawn through its filter once (TINT.noBuild:
// the strip keeps the picture, so its sheets are not needed), and the cards' art is decoded ahead in idle time (perfmemo.js PWARM,
// casinoWallCards). The same cards as before, in the same places.
let CASINO_WALL = null, CASINO_WALL_T = 0, CASINO_WALL_P = null, CASINO_WALL_CARDS = null;
function casinoWallCards() {
  if (CASINO_WALL_CARDS) return CASINO_WALL_CARDS;
  const W = CASINO.wall, ids = Object.keys(SPECIES).filter(id => D.monsters[id]); if (!ids.length) return null;
  const r = rng(77), rows = [];
  for (let k = 0; k < W.rows; k++) { const row = []; for (let i = 0; i < W.per; i++) { const sp = ids[Math.floor(r() * ids.length)]; row.push([sp, Math.floor(r() * r() * 10)]); } rows.push(row); }
  return (CASINO_WALL_CARDS = rows);
}
function casinoWallBake(now) {
  const W = CASINO.wall, cards = casinoWallCards(); if (!cards) return null;
  const P = CASINO_WALL_P || (CASINO_WALL_P = []), k = P.length, sw = W.per * (W.w + W.gap);
  const c = document.createElement('canvas'); c.width = sw * RES; c.height = W.h * RES; const g = c.getContext('2d');
  ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.clearRect(0, 0, sw, W.h);
  if (typeof TINT !== 'undefined') TINT.noBuild = true;
  try { cards[k].forEach(([sp, tier], i) => { const card = makeCard(sp, tier); try { drawTFCard(card, W.gap / 2 + i * (W.w + W.gap), 0, W.w, W.h, CARD_STILL, {}); } catch (e) { drawCardBack(W.gap / 2 + i * (W.w + W.gap), 0, W.w, W.h, now); } }); }
  finally { if (typeof TINT !== 'undefined') TINT.noBuild = false; }
  g.drawImage(cv, 0, 0, sw * RES, W.h * RES, 0, 0, sw * RES, W.h * RES); ctx.restore(); P.push(c);
  return P.length >= W.rows ? P : null;
}
// (called before the screen is clipped, so the rows can be drawn at the top left and copied; the frame then paints over them)
function casinoWallReady(now) { if (!CASINO_WALL && (CASINO_WALL_T ||= now) && now - CASINO_WALL_T > CASINO.wall.wait) CASINO_WALL = casinoWallBake(now); }
function drawCasinoFloor(now) {
  const W = CASINO.wall, S = PACHI.screen, sw = W.per * (W.w + W.gap);
  ctx.fillStyle = '#12061e'; ctx.fillRect(S.x, S.y, S.w, S.h);
  for (let k = 0; k < W.rows; k++) {
    const y = S.y + W.top - 30 + k * (W.h + W.rowGap), dir = k % 2 ? 1 : -1, off = ((now / W.ms[k]) % sw) * dir;
    for (let x = S.x - sw + (((off % sw) + sw) % sw); x < S.x + S.w; x += sw) {
      if (CASINO_WALL) ctx.drawImage(CASINO_WALL[k], x, y, sw, W.h);
      else for (let i = 0; i < W.per; i++) drawCardBack(x + W.gap / 2 + i * (W.w + W.gap), y, W.w, W.h, now);
    }
  }
  ctx.fillStyle = `rgba(20,6,40,${W.dim})`; ctx.fillRect(S.x, S.y, S.w, S.h);
  const v = ctx.createRadialGradient(VW / 2, 175, 110, VW / 2, 175, 390); v.addColorStop(0, 'rgba(10,2,20,0.1)'); v.addColorStop(1, 'rgba(8,2,14,0.8)'); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH);
}
function casinoPanel(x, y, w, h, label, now) {
  ctx.save(); ctx.shadowColor = 'rgba(255,190,70,0.5)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = 'rgba(10,4,16,0.9)'; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#c8861a'); g.addColorStop(1, '#fff0b8'); ctx.strokeStyle = g; ctx.lineWidth = 2; rrect(ctx, x + 1, y + 1, w - 2, h - 2, 6); ctx.stroke();
  const b = ctx.createLinearGradient(0, y + 5, 0, y + 20); b.addColorStop(0, '#e02040'); b.addColorStop(1, '#8a0c20'); ctx.fillStyle = b; rrect(ctx, x + 6, y + 5, w - 12, 15, 3); ctx.fill(); text(label, x + w / 2, y + 12.5, '#ffe9a8', 8.5);
}
function drawPaytable(now) {
  const T = CASINO.table, lit = Math.floor(now / 130) % RANKS.length; casinoPanel(T.x, T.y, T.w, T.h, 'PAYTABLE', now);
  RANKS.forEach((_, i) => {
    const t = RANKS.length - 1 - i, y = T.y + T.top + i * T.row, top = t === 9, col = t === 9 ? rankColor(9, now) : rankSolid(t);   // (the best at the top)
    if (i === lit || top) { ctx.fillStyle = top ? `rgba(255,210,63,${0.2 + 0.14 * Math.sin(now / 120)})` : 'rgba(255,255,255,0.08)'; ctx.fillRect(T.x + 6, y - 9, T.w - 12, 18); }
    text(RANKS[t], T.x + 12, y, col, 8.5, 'left'); text(pachiTitle(t)[1], T.x + T.w / 2 - 5, y, top ? '#ffe08a' : '#a89878', 8); text(`${GACHA_RATES[t]}%`, T.x + T.w - 10, y, '#e8e2cf', 8, 'right');
  });
  text(`x10: one ${RANKS[GACHA_FLOOR.tier]}+ sure`, T.x + T.w / 2, T.y + T.h - 9, '#ffd27a', 6.5);   // (the x10 floor: gacha.js)
}
function drawRecord(pr, now) {
  const C = CASINO.record, cx = C.x + C.w / 2, best = pr.pullBest; casinoPanel(C.x, C.y, C.w, C.h, 'YOUR RECORD', now);
  text('BEST PULL', cx, C.y + 30, '#a89878', 8); text(best == null ? '— —' : RANKS[best], cx, C.y + 47, best == null ? '#6a6458' : rankColor(best, now), 16);
  text(best == null ? '' : `${pachiTitle(best)[1]} FEVER`, cx, C.y + 63, '#ffe9a8', 8); text(`Summons  ${pr.pulls || 0}`, cx, C.y + 82, '#e8e2cf', 8);
}
// the piles of cards either side of the buttons: edges in cream and gold, slightly untidy, with a card back on top
function casinoCardStacks(now) {
  const S = CASINO.stack;
  CASINO.stacks.forEach(([x, foot, n, lean], i) => {
    const top = foot - S.h / 2 - n * S.step;
    ctx.save(); ctx.translate(x, top); ctx.rotate(lean);
    for (let k = n; k >= 1; k--) { const dx = Math.sin(k * 2.7 + i) * 1.2; ctx.fillStyle = k % 3 === 0 ? '#c8a24a' : k % 2 ? '#f4ecd8' : '#b8ac98'; rrect(ctx, -S.w / 2 + dx, -S.h / 2 + k * S.step, S.w, S.h, 2.5); ctx.fill(); }
    drawCardBack(-S.w / 2, -S.h / 2, S.w, S.h, now);
    ctx.restore();
    const q = ((now / 1700) + i * 0.31) % 1; casinoFx(CASINO.fx.star8, CASINO.fx.white, x + S.w * 0.3, top - S.h * 0.3, 22 * Math.sin(q * Math.PI), q, 1);
  });
}
// the wheel lying on the floor in perspective: a shadow, a thick gold edge with bulbs, then the wheel itself foreshortened
function drawFloorWheel(cx, cy, R, ang, a, now) {
  const T = CASINO.circle.tilt, edge = R * 0.07;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + edge + 7, R + 14, (R + 14) * T, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0); g.addColorStop(0, '#5a2a08'); g.addColorStop(0.3, '#ffcf6a'); g.addColorStop(0.5, '#fff6c8'); g.addColorStop(0.7, '#d89a2a'); g.addColorStop(1, '#5a2a08');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy + edge, R + 6, (R + 6) * T, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(cx - R - 6, cy, R * 2 + 12, edge);
  for (let i = 0; i < 28; i++) { const u = i / 27 * 2 - 1, on = (i + Math.floor(now / 70)) % 4 === 0, y = cy + edge * 0.5 + Math.sqrt(Math.max(0, 1 - u * u)) * (R + 6) * T; ctx.fillStyle = on ? '#fffbe0' : '#7a3a0c'; ctx.beginPath(); ctx.arc(cx + u * (R + 5), y, on ? 2.2 : 1.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, T); drawMagicCircle(0, 0, R, ang); ctx.restore();
  ctx.restore();
}
// light rising off the rim of the wheel
function casinoPillars(cx, cy, R, ang, now) {
  const C = CASINO, T = C.circle.tilt; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < C.pillars; i++) {
    const an = ang * 1.2 + i / C.pillars * Math.PI * 2, x = cx + Math.cos(an) * R * 0.9, y = cy + Math.sin(an) * R * 0.9 * T, h = C.pillarH * (0.7 + 0.3 * Math.sin(now / 240 + i)), w = 5 + 4 * (Math.sin(an) + 1), g = ctx.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, 'rgba(200,140,255,0)'); g.addColorStop(1, i % 2 ? 'rgba(255,200,90,0.75)' : 'rgba(190,120,255,0.75)'); ctx.fillStyle = g; ctx.fillRect(x - w / 2, y - h, w, h);
  }
  ctx.restore();
}
// the card of fate in the air (one card), turning slowly, with a beam under it and motes circling it
function drawFloatingDeck(cx, cy, floorY, now) {
  const C = CASINO, D = C.deck, F = C.fx, bob = Math.sin(now / 600) * 4, y = cy + bob, turn = Math.sin(now / 1500) * 0.45, sx = Math.cos(turn), T = C.circle.tilt;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, y, 0, floorY); g.addColorStop(0, 'rgba(255,220,130,0)'); g.addColorStop(1, 'rgba(255,210,110,0.2)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 34 * sx, y + 30); ctx.lineTo(cx + 34 * sx, y + 30); ctx.lineTo(cx + 52, floorY); ctx.lineTo(cx - 52, floorY); ctx.closePath(); ctx.fill();
  ctx.restore();
  casinoFx(F.ring, F.gold, cx, floorY, 150, 0, 0.55);   // its light on the wheel
  const orbit = back => { for (let i = 0; i < C.orbit; i++) { const an = now / 900 + i / C.orbit * Math.PI * 2, s = Math.sin(an); if ((s < 0) !== back) continue; const r = 62 + (i % 3) * 8, x = cx + Math.cos(an) * r, oy = y + s * r * T - 10 + (i % 4) * 9; if (i % 3) { ctx.fillStyle = i % 2 ? '#ffe08a' : '#ffffff'; ctx.fillRect(x - 1.2, oy - 1.2, 2.4 + s, 2.4 + s); } else casinoCoin(x, oy, 16 + s * 4, now + i * 60); } };
  orbit(true);
  ctx.save(); ctx.translate(cx, y); ctx.transform(sx, Math.sin(turn) * 0.1, 0, 1, 0, 0);
  drawCardBack(-D.w / 2, -D.h / 2, D.w, D.h, now, { glow: '#ffd23f', blur: 12 }); ctx.restore();
  orbit(false);
}
function drawCasinoShrine(game, m, now) {
  const C = CASINO, O = C.circle, pr = game.profile, coins = pr.coins || 0, wx = O.x, ang = m.ang || 0, L = cabLight(null, now);
  casinoWallReady(now); ctx.save(); clipScreen();
  drawCasinoFloor(now); drawFloorWheel(wx, O.y, O.r, ang, 1, now); casinoPillars(wx, O.y, O.r, ang, now);
  drawFloatingDeck(O.x, C.deck.y, O.y, now);
  drawPaytable(now); drawRecord(pr, now);
  ctx.restore();
  drawCabinetFrame(L, now); drawCabinetTray(L, now); drawLogoPlate('SUMMONING SHRINE', now);
  casinoCardStacks(now);
  summonTokens(coins, now, false);
  const left = nextCoinsIn(pr), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60; ledPlate(404, 310, 90, 22, coins, now, `+${COIN_PER_HOUR} in ${mm}:${String(ss).padStart(2, '0')}`);
  text('1 ×10 · 2 ×100 · Esc leave', 449, 357, '#c8b8e8', 7);
}
// THE SUMMON TOKENS, in place of buttons: on the console stand a single face-down card on a gold stand (summon one) and a fan
// of ten (summon ten), each with a ribbon naming it. Point at one and it rises with a soft light round it; without the credits
// for it, it sits dim. GBTN still holds where they are clicked. busy: during the summon itself, both sit still.
const SUMMON_TOKEN = { ten: { n: 5, w: 36, h: 52, col: '#ffc21f', label: '×10', spread: 0.22 }, hund: { n: 7, w: 36, h: 52, col: '#5ab8ff', label: '×100', spread: 0.18 } };   // (more cards in the fan for the bigger summon)
function summonToken(B, T, on, hov, now) {
  const cx = B.x + B.w / 2, base = B.y + B.h - 14, lift = hov ? 5 + Math.sin(now / 200) : 0;
  ctx.save(); if (!on) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(cx, base + 3, B.w * 0.42, 6, 0, 0, Math.PI * 2); ctx.fill();   // the gold stand
  const sg = ctx.createLinearGradient(cx - B.w * 0.4, 0, cx + B.w * 0.4, 0); ['#6a3606', '#fff0b8', '#c8861a', '#fff6c8', '#6a3606'].forEach((c, i) => sg.addColorStop(i / 4, c)); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, base, B.w * 0.4, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a0a30'; ctx.beginPath(); ctx.ellipse(cx, base - 1, B.w * 0.33, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (hov && on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(cx, base - 24, 4, cx, base - 24, 46); G.addColorStop(0, hexA(T.col, 0.45)); G.addColorStop(1, hexA(T.col, 0)); ctx.fillStyle = G; ctx.fillRect(cx - 46, base - 70, 92, 92); ctx.restore(); }
  for (let i = 0; i < T.n; i++) {   // the card, or the fan
    const a = T.n > 1 ? (i - (T.n - 1) / 2) * T.spread : 0;
    ctx.save(); ctx.translate(cx, base - 2 - lift); ctx.rotate(a); drawCardBack(-T.w / 2, -T.h, T.w, T.h, now, hov && on && i === (T.n - 1) / 2 ? { glow: T.col, blur: 10 } : {}); ctx.restore();
  }
  const rw = B.w - 16, ry = base + 1;   // the ribbon (as wide as its own spot: three stand side by side)
  const rg = ctx.createLinearGradient(0, ry, 0, ry + 13); rg.addColorStop(0, T.col); rg.addColorStop(1, shadeOf(T.col)); ctx.fillStyle = rg;
  ctx.beginPath(); ctx.moveTo(cx - rw / 2 - 6, ry); ctx.lineTo(cx + rw / 2 + 6, ry); ctx.lineTo(cx + rw / 2, ry + 6.5); ctx.lineTo(cx + rw / 2 + 6, ry + 13); ctx.lineTo(cx - rw / 2 - 6, ry + 13); ctx.lineTo(cx - rw / 2, ry + 6.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `8px ${FEVER.font}`; ctx.strokeStyle = '#10040c'; ctx.lineWidth = 2.5; const s = `${T.label} SUMMON`; ctx.strokeText(s, cx, ry + 7); ctx.fillStyle = '#ffffff'; ctx.fillText(s, cx, ry + 7); ctx.restore();
  ctx.restore();
}
function summonTokens(coins, now, busy) {
  const over = B => !busy && mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  for (const k of Object.keys(GBTN)) { const B = GBTN[k]; summonToken(B, SUMMON_TOKEN[k], busy || coins >= B.n, coins >= B.n && over(B), now); }
}
// behind the revealed cards: the casino on the big screen, with the wheel turning on the floor under them
function drawSummonStage(now) {
  const O = CASINO.circle; casinoWallReady(now); ctx.save(); clipScreen(); drawCasinoFloor(now); drawFloorWheel(O.x, 226, 190, now / 1500, 0.9, now);
  const S = PACHI.screen; ctx.fillStyle = 'rgba(8,4,14,0.3)'; ctx.fillRect(S.x, S.y, S.w, S.h); ctx.restore();
}

;
// ==== js/cabinet.js ====
'use strict';
// THE CABINET: the summon happens inside a premium pachinko machine that fills the view, a lacquered gold-rimmed console with lit
// glass dome buttons in front of a huge screen. Every part of the cabinet takes its light from the stage of the summon, so the
// frame is pre-rendered once per colour and cross-faded (cabLight).
// (2026-12-05, THE Z CARD FRAME, the user's pick after three rounds of mock-ups: "I want the Z card to be main focus, I WANT
// CARDS!" The frame is built from the game's own card back: the card's glowing Z emblem crowning the screen in a gold ring,
// tilted Z cards down both sides, a studded chrome
// rim trimmed in the card's gold with a gem in each gold corner, LED columns at the edges, and the violet crystal wall behind,
// calmer and darker toward the edges. Mock-ups, notes and the Gemini art it follows are in the side-session notes, summon-frame/.
// The old crystal frame (side gems, crown) is in _scrapped/cabinet.js.before_zcard_frame_2026-12-05.)
// (2026-12-05, later: the crown was first a big Z card with a fan of Z cards behind it. The user: "Make the fanning cards
// smaller ... eye sore with 2 of the same cards like that", then "remove the fanning cards", then "remove that card and replace
// it with the Shrine Z symbol". It is now the Z emblem cut from the card back. The card crown is in
// _scrapped/cabinet.js.before_z_sigil_crown_2026-12-05. Then "make the shrine symbol smaller": 46 across was cut to 26, about
// the height of the rim, the user's pick of four sizes.)
const CAB = {
  seed: 7, sweepMs: 9,
  themes: {
    violet: { hue: n => 272 + n * 42, sat: 88, light: 1, col: '#b48aff' },
    green: { hue: n => 165 + n * 34, sat: 95, light: 1.05, col: '#4affc0' },
    red: { hue: n => 350 + n * 14, sat: 95, light: 1, col: '#ff3048' },
    gold: { hue: n => 42 + n * 12, sat: 95, light: 1.1, col: '#ffd23f' },
    rainbow: { hue: (n, x, y) => (x * 0.7 + y * 0.9 + n * 30 + 360) % 360, sat: 100, light: 1.1, col: '#ffffff' },
    dark: { hue: n => 262 + n * 20, sat: 50, light: 0.26, col: '#3a2a5a' },
  },
  // the Z cards: side = [x, y, tilt] down the left (mirrored on the right); sigil = the crown: the card back's Z emblem
  // (a circle of the card back art, centre sx, sy, radius sr) drawn d across at (x, y) in a gold ring; ledX = the LED columns; wall = facet size, dimming, edge darkening
  cards: { w: 46, h: 69, side: [[30, 22, -0.34], [46, 94, 0.26], [31, 166, -0.22], [46, 238, 0.3]], sigil: { x: 320, y: 26, d: 26, sx: 120, sy: 165, sr: 56 } },
  ledX: 6, rim: 12, wall: { cell: 44, dim: 0.72, edge: 0.5 },
  tray: { top: 292, peak: 276 }, plate: { w: 236, y: 258, h: 28 },
  bake: {},
};
// the LED studs along the middle of the chrome rim (top and sides; the console hides the bottom)
CAB.studs = (() => { const S = PACHI.screen, p = [], d = 6.5; for (let x = S.x + 22; x < S.x + S.w - 14; x += 22) p.push([x, S.y - d]); for (let y = S.y + 22; y < S.y + S.h - 10; y += 22) { p.push([S.x - d, y]); p.push([S.x + S.w + d, y]); } return p; })();
// (LAG REPORT HF5FUT, 2026-12-03: each light is a ready-made picture, assets/cab/<name>.png, made by cabBakeDraw below with the
// same seed, so the same pixels; drawing one on the user's phone took 100-135 ms, a stall wherever it ran. Until its picture has
// loaded a light is drawn as before. After changing cabBakeDraw or CAB, make the pictures again: tools/test/cab_export.js)
const cabPic = name => 'assets/cab/' + name + '.png';
function cabBake(name) {
  const im = img(cabPic(name));
  if (im && im.complete && im.naturalWidth) return im;
  // (drawn while the picture loads, and kept only until it has; not kept before the card back has loaded, or the frame would
  // stay without its cards)
  if (CAB.bake[name]) return CAB.bake[name];
  const c = cabBakeDraw(name), cb = img(CARD_BACK); if (cb && cb.complete && cb.naturalWidth) CAB.bake[name] = c;
  return c;
}
const cabHsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${Math.max(0, Math.min(97, l))}%)`;
const cabChrome = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#ffffff', '#8a94a8', '#eef2f8', '#4a5468', '#dfe5ef', '#7a8498', '#ffffff'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabGold = (g, x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((s, i, a) => c.addColorStop(i / (a.length - 1), s)); return c; };
const cabRound = (g, d) => { const S = PACHI.screen; g.roundRect(S.x - d, S.y - d, S.w + 2 * d, S.h + 2 * d, Math.max(1, S.r + d)); };
const cabPoly = (g, P) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
// one Z card back, turned by a, with a coloured glow round it and optionally darkened
function cabCard(g, x, y, w, h, a, glow, blur, dark) {
  const im = img(CARD_BACK); g.save(); g.translate(x, y); g.rotate(a);
  if (glow) { g.shadowColor = glow; g.shadowBlur = blur; }
  if (im && im.complete && im.naturalWidth) g.drawImage(im, -w / 2, -h / 2, w, h); else { g.fillStyle = '#1a1440'; g.fillRect(-w / 2, -h / 2, w, h); }
  g.shadowBlur = 0; if (dark) { g.fillStyle = `rgba(6,2,16,${dark})`; g.fillRect(-w / 2, -h / 2, w, h); }
  g.restore();
}
function cabBakeDraw(name) {
  const T = CAB.themes[name], S = PACHI.screen, cx = VW / 2, E = CAB.cards, Wl = CAB.wall, c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  const g = c.getContext('2d'), r = rng(CAB.seed + 11), glow = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light); g.scale(2, 2);
  g.save(); g.beginPath(); g.rect(0, 0, VW, VH); cabRound(g, 0); g.clip('evenodd');
  g.fillStyle = '#08040e'; g.fillRect(0, 0, VW, VH);
  // the crystal wall: a jittered grid cut into triangles, each with its own light, brightest near the screen
  const C = Wl.cell, pts = [];
  for (let j = 0; j <= Math.ceil(VH / C) + 1; j++) { pts[j] = []; for (let i = 0; i <= Math.ceil(VW / C) + 1; i++) pts[j][i] = [i * C + (r() - 0.5) * C * 0.7, j * C + (r() - 0.5) * C * 0.7]; }
  const tri = (a, b, d) => {
    const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, n = r() * 2 - 1, dist = Math.max(Math.abs(x - VW / 2) - S.w / 2, Math.abs(y - (S.y + S.h / 2)) - S.h / 2), near = 1 - Math.min(1, Math.max(0, dist) / 70);
    const l = (18 + r() * r() * 66 + near * 14) * T.light * Wl.dim * (1 - Wl.edge * Math.min(1, Math.max(0, dist - 20) / 60));
    g.fillStyle = cabHsl(T.hue(n, x, y), T.sat, l); g.strokeStyle = g.fillStyle; g.lineWidth = 0.6; cabPoly(g, [a, b, d]); g.fill(); g.stroke();
  };
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < pts[j].length - 1; i++) { const a = pts[j][i], b = pts[j][i + 1], d = pts[j + 1][i], e = pts[j + 1][i + 1]; if ((i + j) % 2) { tri(a, b, d); tri(b, e, d); } else { tri(a, b, e); tri(a, e, d); } }
  const vg = g.createRadialGradient(cx, 160, 220, cx, 160, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  // the LED columns' chrome channels, then the Z cards down both sides
  for (const x of [CAB.ledX, VW - CAB.ledX]) { g.fillStyle = '#0c0816'; g.fillRect(x - 4.5, 0, 9, 300); g.fillStyle = cabChrome(g, x - 5, 0, x + 5, 0); g.fillRect(x - 5, 0, 1, 300); g.fillRect(x + 4, 0, 1, 300); }
  for (const s of [1, -1]) for (const [x, y, a] of E.side) cabCard(g, s > 0 ? x : VW - x, y, E.w, E.h, s * a, glow, 16, 0);
  g.restore();
  // the chrome rim, bevelled, with a gold trim outside and a thin gold line round the screen
  const out = CAB.rim;
  g.fillStyle = 'rgba(0,0,0,0.8)'; g.beginPath(); cabRound(g, out + 2); cabRound(g, -1); g.fill('evenodd');
  g.fillStyle = cabChrome(g, S.x, S.y - out, S.x + S.w, S.y + S.h + out); g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  const sh = g.createLinearGradient(0, S.y - out, 0, S.y + S.h + out); sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = sh; g.beginPath(); cabRound(g, out); cabRound(g, -1); g.fill('evenodd');
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 0.8; g.beginPath(); cabRound(g, out - 0.6); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 1.2; g.beginPath(); cabRound(g, 0.2); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.6; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x - 14, 0, S.x + S.w + 14, 0); g.lineWidth = 2.2; g.beginPath(); cabRound(g, out + 1.4); g.stroke();
  g.strokeStyle = cabGold(g, S.x, 0, S.x + S.w, 0); g.lineWidth = 0.9; g.beginPath(); cabRound(g, -0.2); g.stroke();
  for (const [x, y] of CAB.studs) { g.fillStyle = '#1a1024'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 0.6; g.stroke(); }
  // gold corner brackets with a gem, as on the card itself (blue and violet in turn)
  [[S.x - out, S.y - out, 1, 1, 210], [S.x + S.w + out, S.y - out, -1, 1, 280], [S.x - out, S.y + S.h + out, 1, -1, 280], [S.x + S.w + out, S.y + S.h + out, -1, -1, 210]].forEach(([x, y, sx, sy, hu]) => {
    const P = [[x, y], [x + sx * 26, y], [x + sx * 22, y + sy * 4], [x + sx * 4, y + sy * 4], [x + sx * 4, y + sy * 22], [x, y + sy * 26]];
    g.fillStyle = 'rgba(0,0,0,0.6)'; cabPoly(g, P.map(p => [p[0], p[1] + 1.5])); g.fill();
    g.fillStyle = cabGold(g, x, y, x + sx * 26, y + sy * 26); cabPoly(g, P); g.fill(); g.strokeStyle = '#4a2604'; g.lineWidth = 0.6; g.stroke();
    const gx = x + sx * 7.5, gy = y + sy * 7.5, gg = g.createRadialGradient(gx - 1, gy - 1, 0.5, gx, gy, 4.2); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.35, `hsl(${hu},100%,62%)`); gg.addColorStop(1, `hsl(${hu},100%,22%)`);
    g.fillStyle = cabGold(g, gx - 5, gy - 5, gx + 5, gy + 5); g.beginPath(); g.arc(gx, gy, 5.2, 0, 7); g.fill(); g.fillStyle = gg; g.beginPath(); g.arc(gx, gy, 4, 0, 7); g.fill();
  });
  // the crown: a halo, motes above it, then the Z emblem on a dark disc glowing in the stage colour, in a gold ring
  const hal = g.createRadialGradient(cx, 28, 4, cx, 28, 70); hal.addColorStop(0, cabHsl(T.hue(0, cx, 20), 100, 70 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.55)')); hal.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = hal; g.fillRect(cx - 80, 0, 160, 100); g.restore();
  g.fillStyle = '#fff6c8'; for (let i = 0; i < 16; i++) { const an = -Math.PI * (0.08 + r() * 0.84), d = 40 + r() * 34, x = cx + Math.cos(an) * d * 1.25, y = 70 + Math.sin(an) * d; if (y < 30) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x, y, 0.6 + r() * 0.7, 0, 7); g.fill(); } } g.globalAlpha = 1;
  const Z = E.sigil, zr = Z.d / 2, cb = img(CARD_BACK);
  g.save(); g.shadowColor = cabHsl(T.hue(0, cx, 0), 100, 66 * T.light).replace('hsl', 'hsla').replace('%)', '%,0.9)'); g.shadowBlur = 16; g.fillStyle = '#0c0a2a'; g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.fill(); g.restore();
  if (cb && cb.complete && cb.naturalWidth) { g.save(); g.beginPath(); g.arc(Z.x, Z.y, zr, 0, 7); g.clip(); g.drawImage(cb, Z.sx - Z.sr, Z.sy - Z.sr, 2 * Z.sr, 2 * Z.sr, Z.x - zr, Z.y - zr, Z.d, Z.d); g.restore(); }
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.4; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  g.strokeStyle = cabGold(g, Z.x - zr, Z.y - zr, Z.x + zr, Z.y + zr); g.lineWidth = 2; g.beginPath(); g.arc(Z.x, Z.y, zr + 1, 0, 7); g.stroke();
  return c;
}
// which light the cabinet is in right now: { a, b, mix (how far from a to b), col }
function cabLight(m, now) {
  if (!m || !m.results) return { a: 'violet', b: 'gold', mix: 0.5 + 0.5 * Math.sin(now / 1800), col: '#c8a0ff' };
  const P = PACHI, k = m.pk, age = k.jacked ? m.t - k.jacked : -1;
  if (age >= 0) { if (age < P.blank) return { a: 'dark', b: 'dark', mix: 0, col: '#3a2a5a' }; return { a: 'rainbow', b: m.best >= P.bigFrom ? 'rainbow' : 'gold', mix: 0.5 + 0.5 * Math.sin(now / 200), col: `hsl(${(now / 3) % 360},100%,65%)` }; }
  if (m.t < P.start) return { a: 'dark', b: 'violet', mix: Math.min(1, m.t / P.start), col: '#b48aff' };
  if (m.reach && m.t > P.stops[2]) { const on = Math.floor(now / 110) % 2; return { a: 'green', b: 'red', mix: on * Math.min(1, (m.t - P.stops[2]) / 1600), col: on ? '#ff3048' : '#4affc0' }; }
  return { a: 'violet', b: 'green', mix: Math.min(1, Math.max(0, (m.t - P.start) / 900)), col: '#6ac8ff' };
}
function drawCabinetFrame(L, now) {
  const S = PACHI.screen, F = CASINO.fx, A = cabBake(L.a), cx = VW / 2, col = L.col.startsWith('#') ? L.col : '#ffffff'; ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(A, 0, 0, VW, VH); if (L.mix > 0 && L.b !== L.a) { ctx.globalAlpha = L.mix; ctx.drawImage(cabBake(L.b), 0, 0, VW, VH); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.roundRect(S.x - 5, S.y - 5, S.w + 10, S.h + 10, S.r + 4); ctx.clip('evenodd');
  ctx.globalCompositeOperation = 'lighter';
  const sx = ((now / CAB.sweepMs) % (VW + 400)) - 200, sw = ctx.createLinearGradient(sx - 90, 0, sx + 90, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.3)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  for (const x of [CAB.ledX, VW - CAB.ledX]) for (let i = 0; i < 22; i++) { const y = 10 + i * 12, on = (i + Math.floor(now / 70)) % 3 === 0; ctx.fillStyle = on ? L.col : 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  for (let i = 0; i < 7; i++) { const q = ((now / 900) + i * 0.37) % 1, x = i % 2 ? 36 + (i % 3) * 12 : VW - 36 - (i % 3) * 12, y = 30 + (i * 97) % 240; casinoFx(F.star8, F.white, x, y, 36 * Math.sin(q * Math.PI), q * 2, 1); }
  // the rim's studs light one in five, chasing slowly round in the stage's colour, and the crown card breathes
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  CAB.studs.forEach(([x, y], i) => {
    const on = (i + Math.floor(now / 120)) % 5 === 0;
    if (on) { const G = ctx.createRadialGradient(x, y, 0, x, y, 5.5); G.addColorStop(0, hexA(col, 0.6)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); }
    ctx.fillStyle = on ? hexA('#ffffff', 0.8) : hexA(col, 0.22); ctx.beginPath(); ctx.arc(x, y, on ? 1.6 : 1.4, 0, 7); ctx.fill();
  });
  const k = 0.1 + 0.06 * Math.sin(now / 900), G = ctx.createRadialGradient(cx, 28, 2, cx, 28, 40); G.addColorStop(0, hexA(col, k)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - 40, 0, 80, 70);
  ctx.restore();
}
// the console in front of the screen: black-violet lacquer with crystal facets catching the light, a gold rim along its curved
// top, a strip of lights under the rim chasing in the machine's colour, and the screen's
// light spilling down over it
function cabTrayCurve(T, y0, join) { ctx[join ? 'lineTo' : 'moveTo'](0, T.top + 6 + y0); ctx.quadraticCurveTo(VW * 0.28, T.top + 2 + y0, VW * 0.4, T.peak + 8 + y0); ctx.quadraticCurveTo(VW / 2, T.peak - 8 + y0, VW * 0.6, T.peak + 8 + y0); ctx.quadraticCurveTo(VW * 0.72, T.top + 2 + y0, VW, T.top + 6 + y0); }
function cabTrayY(T, x) {   // the height of the rim at x (the curve sampled, close enough for lights)
  const u = x / VW, seg = (p0, p1, p2, t) => (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2;
  if (u < 0.4) return seg(T.top + 6, T.top + 2, T.peak + 8, u / 0.4); if (u < 0.6) return seg(T.peak + 8, T.peak - 8, T.peak + 8, (u - 0.4) / 0.2); return seg(T.peak + 8, T.top + 2, T.top + 6, (u - 0.6) / 0.4);
}
function drawCabinetTray(L, now) {
  const T = CAB.tray, shape = () => { ctx.beginPath(); ctx.moveTo(0, VH); cabTrayCurve(T, 0, true); ctx.lineTo(VW, VH); ctx.closePath(); };
  ctx.save(); const g = ctx.createLinearGradient(0, T.peak, 0, VH); g.addColorStop(0, '#3a1c58'); g.addColorStop(0.25, '#1a0c2a'); g.addColorStop(1, '#06030a'); ctx.fillStyle = g; shape(); ctx.fill();
  shape(); ctx.clip();
  const r = rng(91); ctx.globalCompositeOperation = 'lighter';   // crystal facets in the lacquer
  for (let i = 0; i < 26; i++) { const x = r() * VW, y = T.peak + r() * (VH - T.peak), w = 18 + r() * 40, k = (Math.sin(now / 1400 + i) + 1) / 2; ctx.fillStyle = hexA(L.col.startsWith('#') ? L.col : '#c8a0ff', 0.03 + 0.05 * k); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y + w * 0.3); ctx.lineTo(x + w * 0.4, y + w * 0.7); ctx.closePath(); ctx.fill(); }
  const lit = ctx.createLinearGradient(0, T.peak, 0, T.peak + 70); lit.addColorStop(0, L.col); lit.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.32; ctx.fillStyle = lit; ctx.fillRect(0, T.peak, VW, 72); ctx.globalAlpha = 1;
  const sx = ((now / 7) % (VW + 300)) - 150, sw = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, 'rgba(255,255,255,0.1)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sw; ctx.fillRect(0, T.peak, VW, VH - T.peak);   // a gleam running along it
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  // the gold rim, then the lights under it
  const rim = ctx.createLinearGradient(0, 0, VW, 0); ['#8a4a08', '#fff0b8', '#c8861a', '#fff6c8', '#c8861a', '#fff0b8', '#8a4a08'].forEach((c, i) => rim.addColorStop(i / 6, c));
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 6; ctx.beginPath(); cabTrayCurve(T, 1); ctx.stroke();
  ctx.strokeStyle = rim; ctx.lineWidth = 3.5; ctx.beginPath(); cabTrayCurve(T, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); cabTrayCurve(T, -1); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 46; i++) {
    const x = 7 + i * (VW - 14) / 45, y = cabTrayY(T, x) + 7, on = (i + Math.floor(now / 80)) % 4 === 0, near = (i + Math.floor(now / 80)) % 4 === 1;
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(x, y, 0, x, y, 7); G.addColorStop(0, L.col); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.7; ctx.fillStyle = G; ctx.fillRect(x - 7, y - 7, 14, 14); ctx.restore(); }
    ctx.fillStyle = on ? '#ffffff' : near ? L.col : 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.arc(x, y, on ? 1.8 : 1.3, 0, Math.PI * 2); ctx.fill();
  }
}
// a lit glass dome button. Returns nothing: GBTN decides the clicks
function cabDome(cx, cy, rx, ry, col, on, hov, now) {
  const F = CASINO.fx, press = hov ? 2 : 0;
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 1.08, ry * 0.56, 0, 0, Math.PI * 2); ctx.fill();
  const ring = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); ['#6a3606', '#fff0b8', '#c8861a', '#fff6c8', '#6a3606'].forEach((c, i) => ring.addColorStop(i / 4, c)); ctx.fillStyle = ring; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.1, ry * 0.7, 0, 0, Math.PI * 2); ctx.fill();   // a gold socket
  ctx.fillStyle = '#0a0410'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.36, rx * 1.0, ry * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createRadialGradient(cx, cy + ry * 0.4, 2, cx, cy + ry * 0.4, rx * 1.5); G.addColorStop(0, hexA(col.startsWith('#') ? col : '#ffffff', hov ? 0.5 : 0.3)); G.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = G; ctx.fillRect(cx - rx * 1.5, cy - ry, rx * 3, ry * 3); ctx.restore(); }   // its light on the console
  ctx.translate(0, press);
  const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.45, 2, cx, cy, rx * 1.05); if (on) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, '#10061c'); } else { g.addColorStop(0, '#8a8698'); g.addColorStop(1, '#16121e'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
  if (on) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0); ctx.ellipse(cx, cy, rx, ry * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.clip(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); casinoFx(F.twirl1, F.white, 0, 0, rx * 2.6, now / 300, hov ? 1 : 0.7); casinoFx(F.star9, F.gold, 0, 0, rx * 2.2 + 8 * Math.sin(now / 160), 0, 0.6); ctx.restore(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx - rx * 0.12, cy - ry * 0.3, rx * 0.62, ry * 0.42, -0.2, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke();
  ctx.restore();
}
function drawLogoPlate(str, now) {
  const P = CAB.plate, cx = VW / 2, y = P.y, w = P.w / 2, h = P.h, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.18, '#c8861a'); g.addColorStop(1, '#2a0a30');
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - w + 16, y); ctx.lineTo(cx + w - 16, y); ctx.lineTo(cx + w, y + h / 2); ctx.lineTo(cx + w - 16, y + h); ctx.lineTo(cx - w + 16, y + h); ctx.lineTo(cx - w, y + h / 2); ctx.closePath(); ctx.fill(); ctx.restore();
  feverWord(str, cx, y + h / 2 - 1, 15, 9999, 0, true, now);
}
function ledPlate(x, y, w, h, value, now, sub) {
  const fx = x - 8, fy = y - 15, fw = w + 16, fh = h + (sub ? 34 : 22);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('CREDITS', x + w / 2, fy + 7.5, '#ffe08a', 7);
  ctx.fillStyle = '#16040a'; rrect(ctx, x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,80,90,0.5)'; ctx.lineWidth = 1; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `15px ${FEVER.font}`; ctx.fillStyle = 'rgba(255,50,60,0.12)'; ctx.fillText('8888', x + w / 2, y + h / 2); ctx.shadowColor = '#ff3a4a'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = '#ff4a5a'; ctx.fillText(String(value).padStart(4, '0'), x + w / 2, y + h / 2); ctx.restore();
  if (sub) text(sub, x + w / 2, y + h + 9, '#e8dcff', 7);
}
function clipScreen() { const S = PACHI.screen; ctx.beginPath(); ctx.roundRect(S.x, S.y, S.w, S.h, S.r); ctx.clip(); }

;
// ==== js/questmark.js ====
'use strict';
// QUEST MARKS: a speech bubble with a red "!" pops up over anyone or anything with something for you to do right now: taking
// on or moving a quest forward by talking to them. It is not shown while you are off doing the work, so a "!" always means
// "go here"; the main story's next goal has the same bubble with a gold star in it. Art: "Animated emote bubbles" by Romain Oltra (OpenGameArt, CC0), row 3 of the sheet, at assets/quest_mark.png.
const QMARK = { sheet: 'assets/quest_mark.png', star: 'assets/quest_star.png', size: 16, frames: 8, ms: 70, cycle: 3200, scale: 1, bob: 1.5, bobMs: 240, npcTop: 50, wellBank: '042', wellPlace: 'Windmill Hill' };
function questMarkNpc(game, a) {
  const pr = game.profile, w = game.world; if (!pr) return false;
  if (a.wanderer && !a.wanderer.done) return true;   // a traveller far from home
  const S = storyState(pr), C = storyChapter(pr), st = storyStep(pr);
  if (C && a.role === 'story' && a.storyTown === C.zone && st && st.id === 'town') return true;   // the chapter's closing Elder
  if (C && S.step === -1 && giverMatch(a, C)) return true;   // the next chapter's giver
  if (a.role === 'quest' && !(pr.quests && pr.quests.active.length)) return true;   // the Guild, when you carry no contract
  if (a.label === 'Washer Bree' && wellQ(pr).step === 1) return true;
  for (const Q of SIDE_QUESTS) {
    const q = sqOf(pr, Q.id), step = sqStep(pr, Q);
    if (!q && Q.giver === a.label && (pr.lv || 1) >= Q.lv) return true;
    if (q && step && step.type === 'talk' && step.who === a.label) return true;
  }
  if (a.role === 'collector' && curioReady(pr)) return true;
  if (favourMark(pr, a)) return true;   // today's small favour (folkday.js)
  if (a.role === 'tent' && w && w.door) { const S = tentState(pr, w.door.tentKey, w.door.tentRegion); return S.state === 0 || (S.state === 1 && S.have >= TENT.need); }
  if (a.role === 'tree' && w && w.door) { const T = treeState(pr, w.door.treeKey); if (T.state === 0 || (T.state === 1 && (T.kind === 'food' ? edibleCount(pr) >= T.need : T.have >= T.need))) return true; }
  return false;
}
function questMarkWell(game) { const pr = game.profile, w = game.world; if (!pr) return false; const n = wellQ(pr).step; return n === 0 || n === 3 || n === 5 || (n === 4 && !(w && w.actors.some(a => a.wellBoss && !a.dead))); }
const isQuestWell = o => o.bank === QMARK.wellBank && o.landmark === QMARK.wellPlace;
function drawQuestMark(x, y, now, star = false) {
  const M = QMARK, im = img(star ? M.star : M.sheet); if (!im || !im.complete || !im.naturalWidth) return;
  const fr = Math.min(M.frames - 1, Math.floor((now % M.cycle) / M.ms)), by = Math.round(y + Math.sin(now / M.bobMs) * M.bob), s = M.size * M.scale, sm = ctx.imageSmoothingEnabled;   // (it pops up afresh every few seconds)
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fr * M.size, 0, M.size, M.size, Math.round(x - s / 2), by - s / 2, s, s); ctx.imageSmoothingEnabled = sm;
}

;
// ==== js/home.js ====
'use strict';
// Home life in Hearthvale: your own house (choose its layout and colours), a farm beside it, a kitchen, hunger,
// a storage chest that catches spare loot, and relic pedestals that grant permanent buffs.
//
//   ITEMS     crops, seeds, food and meals (pr.items), shown in the bag beside the Zenonia 2 goods
//   HUNGER    drains while you hunt (not in town); hungry heroes hit softer; starving ones lose HP and strength
//             (worse the longer it lasts) and stop regaining MP
//   FARM      a 7 × 3 field (21 plots) right beside your home, and My Chest (the pantry) by the Farm Board: till the ground, plant seeds, water them from the lake, harvest; farming
//             earns Farm XP, and every Farm Level a point to spend on farming stats at the Farm Board
//   KITCHEN   turn crops and meat into meals: filling, worth more than their crops, and each gives its own buff
//             for several minutes (MEAL_FX)
//   STORAGE   duplicate cards and every piece of gear you are not wearing goes here; sell one or SELL ALL
//   RELICS    bosses drop relics; set them on the six pedestals in your home for permanent stat bonuses

// ---------------------------------------------------------------- icons (assets/home_icons.png, 32x32 each)
const HOME_BASE = 200000;   // icon ids at or above this come from the home sheet (see iconCentered)
D.icons.home = { img: 'assets/home_icons.png', frames: Array.from({ length: 51 }, (_, i) => [i * 32, 0, 32, 32]) };
const homeIcon = i => HOME_BASE + i;

// ---------------------------------------------------------------- items
const ITEMS = {
  wheat:   { name: 'Wheat',        icon: 0,  kind: 'crop', hunger: 6,  sell: 6,  desc: 'Golden grain. Bake it into bread, a tart or a burger bun.' },
  carrot:  { name: 'Carrot',       icon: 1,  kind: 'crop', hunger: 12, sell: 10, desc: 'Crunchy and sweet. For stew and salad.' },
  tomato:  { name: 'Tomato',       icon: 2,  kind: 'crop', hunger: 12, sell: 13, desc: 'Ripe and juicy. For stew, salad and burgers.' },
  pumpkin: { name: 'Pumpkin',      icon: 3,  kind: 'crop', hunger: 22, sell: 32, desc: 'A big one, and it sells well. Pie, anyone?' },
  berry:   { name: 'Strawberry',   icon: 4,  kind: 'crop', hunger: 10, sell: 12, desc: 'Sweet berries. For tarts, salad and pie.' },
  // newer crops, drawn with the game's own Zenonia 2 produce art (icon2)
  lettuce:   { name: 'Lettuce',      icon: 1,  icon2: 1028, kind: 'crop', hunger: 8,  sell: 9,  desc: 'Crisp and fresh, and quick to grow. A light snack that slowly heals.' },
  nectarine: { name: 'Nectarine',    icon: 4,  icon2: 1072, kind: 'crop', hunger: 14, sell: 24, desc: 'Sweet and sunny. A bite puts a spring in your step.' },
  moonflower: { name: 'Moonflower',   icon: 28, kind: 'rare', hunger: 0, sell: 800,  desc: 'Takes 3 days to bloom. Too rare to eat raw: cook it.' },
  dragonfruit: { name: 'Dragonfruit', icon: 29, kind: 'rare', hunger: 0, sell: 4000, desc: 'Takes a week to ripen. Too rare to eat raw: cook it.' },
  rope: { name: 'Rope', icon: 46, kind: 'rare', tool: true, use: 'use it at a well (Enter)', hunger: 0, price: 2500, sell: 500, desc: 'Long enough to reach the bottom of a well. Used up when it pulls something out.' },
  egg:  { name: 'Egg',  icon: 47, kind: 'crop', hunger: 10, sell: 25, desc: 'Laid this morning.' },
  milk: { name: 'Milk', icon: 48, kind: 'crop', hunger: 14, sell: 45, desc: 'Fresh from the cow.' },
  wool: { name: 'Wool', icon: 49, kind: 'rare', use: 'spin it into thread at the Workshop (Z), or sell it', hunger: 0, sell: 90, desc: 'Soft sheep\'s wool. Spin it into thread at the Workshop.' },
  truffle: { name: 'Truffle', icon: 50, kind: 'rare', use: 'use it at the Workshop (Z), or sell it', hunger: 0, sell: 220, desc: 'Your pig dug it up. Makes rare seeds and spices at the Workshop.' },
  feed: { name: 'Animal Feed', icon: 0, kind: 'rare', use: 'feed it to a farm animal (Enter)', hunger: 0, sell: 30, desc: 'A rich mix. An animal fed on it gives one extra.' },
  cheese: { name: 'Farmhouse Cheese', icon: 48, kind: 'food', hunger: 24, sell: 150, desc: 'Aged and sharp.' },
  // fish (icon2: the game's own Salmon and Smoked Salmon art from the second sheet)
  fish:        { name: 'Fresh Fish',   icon: 14, icon2: 1029, kind: 'crop', hunger: 8, sell: 40, desc: 'Caught this morning. Better cooked.' },
  prizefish:   { name: 'Prize Fish',   icon: 14, icon2: 1029, kind: 'rare', use: 'cook it at a campfire, or sell it', hunger: 0, sell: 300, desc: 'A rare catch. Too good to eat raw.' },
  grilledfish: { name: 'Grilled Fish', icon: 14, icon2: 921, kind: 'food', hunger: 28, sell: 70, desc: 'Crisp skin, a little salt.' },
  fishskewer:  { name: 'Fish Skewer',  icon: 11, icon2: 921, kind: 'food', hunger: 34, sell: 90, desc: 'Fish and tomato on a stick.' },
  smokedfish:  { name: 'Smoked Fish',  icon: 14, icon2: 921, kind: 'food', hunger: 40, sell: 160, desc: 'A day over the coals, and it keeps for a week.' },
  fishstew:    { name: 'Fish Stew',    icon: 14, icon2: 924, kind: 'food', hunger: 46, sell: 140, desc: 'Milky, peppery, and better the second day.' },
  fishpie:     { name: 'Fish Pie',     icon: 14, icon2: 924, kind: 'food', hunger: 50, sell: 170, desc: 'A proper crust on it, too.' },
  prizefillet: { name: 'Prize Fillet', icon: 14, icon2: 921, kind: 'food', hunger: 52, sell: 420, desc: 'Simple, because it does not need help.' },
  seafeast:    { name: 'Feast of the Deep', icon: 14, icon2: 924, kind: 'food', hunger: 70, sell: 560, desc: 'The kind of meal people row out for.' },
  skewer:     { name: 'Meat Skewer',          icon: 11, kind: 'food', hunger: 34, sell: 34, desc: 'Meat and tomato, turned over the coals.' },
  smokedmeat: { name: 'Smoked Meat',          icon: 14, kind: 'food', hunger: 38, sell: 40, desc: 'Slow and smoky.' },
  friedegg:   { name: 'Pan-Fried Eggs',       icon: 47, kind: 'food', hunger: 28, sell: 60, desc: 'Crisp at the edges.' },
  eggtoast:   { name: 'Egg on Toast',         icon: 10, kind: 'food', hunger: 34, sell: 55, desc: 'Simple and good.' },
  warmmilk:   { name: 'Warm Milk',            icon: 48, kind: 'food', hunger: 20, sell: 55, desc: 'Steaming in the cup.' },
  cheesetoast: { name: 'Melted Cheese Toast', icon: 25, kind: 'food', hunger: 42, sell: 190, desc: 'It stretches.' },
  trailstew:  { name: 'Trail Stew',           icon: 12, kind: 'food', hunger: 46, sell: 45, desc: 'One pot, whatever you had.' },
  pumpsoup:   { name: 'Pumpkin Soup',         icon: 39, kind: 'food', hunger: 44, sell: 95, desc: 'Sweet and thick.' },
  compote:    { name: 'Berry Compote',        icon: 36, kind: 'food', hunger: 30, sell: 70, desc: 'Stewed down in milk.' },
  truffletoast: { name: 'Truffle Toast',      icon: 50, kind: 'food', hunger: 32, sell: 260, desc: 'It smells like money.' },
  carrotcake: { name: 'Ash-Baked Carrot Cake', icon: 13, kind: 'food', hunger: 40, sell: 85, desc: 'Baked in the embers.' },
  moontea:    { name: 'Moonflower Tea',       icon: 32, kind: 'food', hunger: 16, sell: 900, desc: 'Pale and faintly glowing.' },
  grillnect:  { name: 'Grilled Nectarine',    icon: 4,  icon2: 1072, kind: 'food', hunger: 26, sell: 60, desc: 'Warm, soft and sticky-sweet.' },
  lettucewrap: { name: 'Lettuce Wrap',        icon: 11, icon2: 917,  kind: 'food', hunger: 32, sell: 40, desc: 'Grilled meat tucked in crisp leaves.' },
  firecarrot: { name: 'Fire-Roasted Carrots', icon: 1,  kind: 'food', hunger: 30, sell: 24, desc: 'Charred sweet over the campfire.' },
  chartomato: { name: 'Charred Tomatoes',     icon: 2,  kind: 'food', hunger: 28, sell: 30, desc: 'Blistered and smoky.' },
  toastberry: { name: 'Toasted Berries',      icon: 4,  kind: 'food', hunger: 26, sell: 28, desc: 'Warm, sticky and sweet.' },
  emberpump:  { name: 'Ember Pumpkin',        icon: 3,  kind: 'food', hunger: 40, sell: 45, desc: 'Baked whole in the coals.' },
  flatbread:  { name: 'Campfire Flatbread',   icon: 10, kind: 'food', hunger: 30, sell: 14, desc: 'Quick bread off a hot stone.' },
  seed_wheat:   { name: 'Wheat Seeds',   icon: 5, kind: 'seed', crop: 'wheat',   price: 10,  sell: 2, desc: 'Ripe in 5 min of wet soil · 3–5 wheat.' },
  seed_carrot:  { name: 'Carrot Seeds',  icon: 6, kind: 'seed', crop: 'carrot',  price: 14, sell: 3, desc: 'Ripe in 8 min of wet soil · 3–4 carrots.' },
  seed_tomato:  { name: 'Tomato Seeds',  icon: 7, kind: 'seed', crop: 'tomato',  price: 18, sell: 4, desc: 'Ripe in 12 min of wet soil · 3–4 tomatoes.' },
  seed_pumpkin: { name: 'Pumpkin Seeds', icon: 8, kind: 'seed', crop: 'pumpkin', price: 30, sell: 8, desc: 'Ripe in 20 min of wet soil · 2–3 pumpkins.' },
  seed_berry:   { name: 'Berry Seeds',   icon: 9, kind: 'seed', crop: 'berry',   price: 18, sell: 3, desc: 'Ripe in 10 min of wet soil · 3–5 strawberries.' },
  seed_lettuce:   { name: 'Lettuce Seeds',   icon: 6, kind: 'seed', crop: 'lettuce',   price: 14, sell: 2, desc: 'Ripe in 4 min of wet soil · 3–5 lettuces.' },
  seed_nectarine: { name: 'Nectarine Pits',  icon: 9, kind: 'seed', crop: 'nectarine', price: 24, sell: 6, desc: 'Ripe in 15 min of wet soil · 2–3 nectarines.' },
  seed_moonflower:  { name: 'Moonflower Seeds',  icon: 30, kind: 'seed', crop: 'moonflower',  price: 1500, sell: 300,  desc: '3 real days · water once a day · 2–3 moonflowers.' },
  seed_dragonfruit: { name: 'Dragonfruit Seeds', icon: 31, kind: 'seed', crop: 'dragonfruit', price: 5000, sell: 1000, desc: '7 real days · water once a day · 1–2 dragonfruit.' },
  bread:   { name: 'Bread',          icon: 10, kind: 'food', hunger: 35, price: 24, sell: 12, desc: 'Fresh from the oven.' },
  meat:    { name: 'Raw Meat',       icon: 14, kind: 'food', hunger: 8,  sell: 6,  desc: 'From the Wilds. Better cooked.' },
  roast:   { name: 'Roast Meat',     icon: 11, kind: 'meal', hunger: 45, sell: 30,  desc: 'Hearty.' },
  stew:    { name: 'Garden Stew',    icon: 12, kind: 'meal', hunger: 65, sell: 55,  desc: 'Warming.' },
  salad:   { name: 'Garden Salad',   icon: 24, kind: 'meal', hunger: 40, sell: 50,  desc: 'Light and fresh.' },
  tart:    { name: 'Berry Tart',     icon: 25, kind: 'meal', hunger: 40, sell: 60,  desc: 'Sweet!' },
  burger:  { name: "Hunter's Burger", icon: 26, kind: 'meal', hunger: 70, sell: 70, desc: 'Stacked high.' },
  pie:     { name: 'Pumpkin Pie',    icon: 13, kind: 'meal', hunger: 90, sell: 110, desc: 'A feast.' },
  leafsalad:   { name: 'Crisp Leaf Salad',   icon: 24, icon2: 920, kind: 'meal', hunger: 40, sell: 55, desc: 'Lettuce and tomato, nothing more.' },
  orchardbowl: { name: 'Orchard Fruit Bowl', icon: 25, icon2: 912, kind: 'meal', hunger: 45, sell: 80, desc: 'Nectarines and strawberries.' },
  moonbroth: { name: 'Moonlight Broth', icon: 32, kind: 'meal', hunger: 70, sell: 1800, desc: 'It glows faintly in the bowl.' },
  dragonfeast: { name: 'Dragon Feast', icon: 33, kind: 'meal', hunger: 100, sell: 8000, desc: 'Worth the week.' },
};
const itemIcon = id => ITEMS[id].icon2 != null ? ITEM2_BASE + ITEMS[id].icon2 : homeIcon(ITEMS[id].icon);
// Food buffs, for adventuring: everything you eat gives one, for `dur` ms of play. Two slots that stack: a cooked
// MEAL (pr.meal) and a SNACK (pr.snack: raw crops, meat, bread); eating replaces what is in that slot. Kept on the
// profile, so they last through town trips, map changes and saving.
//   atk / hp / mp: +% attack, max HP, max MP · armor: +DEF · crit: +crit % · speed ×move speed · spell ×spell damage
//   guard ×damage taken · regen HP %/s · mpr ×MP regen · exp ×EXP · slow ×hunger drain
const MEAL_FX = {
  // snacks: a few minutes, one good stat each
  wheat:   { slot: 'snack', name: 'Grain Snack',    dur: 240000, hp: 0.08 },
  carrot:  { slot: 'snack', name: 'Sharp Eyes',     dur: 240000, crit: 6 },
  tomato:  { slot: 'snack', name: 'Ripe Strength',  dur: 240000, atk: 0.1 },
  berry:   { slot: 'snack', name: 'Berry Pep',      dur: 240000, speed: 1.1, mpr: 1.3 },
  pumpkin: { slot: 'snack', name: 'Pumpkin Hide',   dur: 240000, hp: 0.12, armor: 3 },
  lettuce: { slot: 'snack', name: 'Garden Fresh',   dur: 240000, regen: 0.004 },
  nectarine: { slot: 'snack', name: 'Sunny Step',   dur: 240000, speed: 1.12 },
  meat:    { slot: 'snack', name: 'Raw Grit',       dur: 180000, atk: 0.08 },
  egg:     { slot: 'snack', name: 'Fresh Start',    dur: 300000, atk: 0.1, hp: 0.06 },
  cheese:  { slot: 'snack', name: 'Aged Strength',  dur: 480000, atk: 0.14, hp: 0.14 },
  milk:    { slot: 'snack', name: 'Strong Bones',   dur: 300000, hp: 0.1, armor: 4 },
  bread:   { slot: 'snack', name: 'Full Belly',     dur: 360000, hp: 0.1, slow: 0.6 },
  // campfire snacks: a little longer and a little stronger than the raw crops
  firecarrot: { slot: 'snack', name: 'Keen Eye',    dur: 420000, crit: 10 },
  grillnect:  { slot: 'snack', name: 'Sun-Warmed',  dur: 420000, speed: 1.18 },
  lettucewrap: { slot: 'snack', name: 'Light Hunter', dur: 420000, atk: 0.08, regen: 0.003 },
  chartomato: { slot: 'snack', name: 'Smoked Fury', dur: 420000, atk: 0.16 },
  toastberry: { slot: 'snack', name: 'Sugar Spark', dur: 420000, speed: 1.15, mpr: 1.6 },
  emberpump:  { slot: 'snack', name: 'Ember Hide',  dur: 480000, hp: 0.18, armor: 5 },
  flatbread:  { slot: 'snack', name: 'Trail Bread', dur: 480000, hp: 0.12, slow: 0.55 },
  fish:        { slot: 'snack', name: 'Raw Catch',    dur: 180000, mpr: 1.2 },
  grilledfish: { slot: 'snack', name: 'Light Step',   dur: 420000, speed: 1.12, crit: 3 },
  fishskewer:  { slot: 'snack', name: 'Hook and Line', dur: 420000, atk: 0.12, mpr: 1.4 },
  smokedfish:  { slot: 'snack', name: 'Long Smoke',   dur: 600000, atk: 0.15, mp: 0.15 },
  fishstew:    { slot: 'snack', name: 'Harbour Warmth', dur: 540000, hp: 0.16, regen: 0.005 },
  fishpie:     { slot: 'snack', name: 'Fisher\'s Luck', dur: 540000, crit: 8, exp: 1.1 },
  prizefillet: { slot: 'snack', name: 'Prize Catch',  dur: 600000, atk: 0.2, crit: 8 },
  seafeast:    { slot: 'snack', name: 'Fed by the Deep', dur: 720000, hp: 0.2, spell: 1.25 },
  skewer:     { slot: 'snack', name: 'Fired Up',     dur: 420000, atk: 0.14, crit: 5 },
  smokedmeat: { slot: 'snack', name: 'Smoked Grit',  dur: 600000, atk: 0.2 },
  friedegg:   { slot: 'snack', name: 'Good Morning', dur: 480000, atk: 0.12, hp: 0.1 },
  eggtoast:   { slot: 'snack', name: 'Steady Start', dur: 480000, hp: 0.14, slow: 0.7 },
  warmmilk:   { slot: 'snack', name: 'Calm Mind',    dur: 480000, mp: 0.2, mpr: 1.6 },
  cheesetoast: { slot: 'snack', name: 'Rich Reserve', dur: 540000, atk: 0.16, hp: 0.16, armor: 3 },
  trailstew:  { slot: 'snack', name: 'Road Mender',  dur: 480000, hp: 0.1, regen: 0.006 },
  pumpsoup:   { slot: 'snack', name: 'Warm Belly',   dur: 540000, hp: 0.2, armor: 4, slow: 0.7 },
  compote:    { slot: 'snack', name: 'Fruit Rush',   dur: 480000, speed: 1.2, mpr: 1.4 },
  truffletoast: { slot: 'snack', name: 'Lucky Nose', dur: 480000, crit: 12, exp: 1.15 },
  carrotcake: { slot: 'snack', name: 'Sweet Focus',  dur: 480000, crit: 8, spell: 1.15 },
  moontea:    { slot: 'snack', name: 'Moon Calm',    dur: 600000, spell: 1.3, mp: 0.25, mpr: 2 },
  // meals: long and strong
  roast:   { slot: 'meal', name: 'Hearty',          dur: 600000, atk: 0.3, hp: 0.15, regen: 0.005 },
  stew:    { slot: 'meal', name: 'Warm & Sturdy',   dur: 720000, hp: 0.4, armor: 8, guard: 0.8, regen: 0.01 },
  salad:   { slot: 'meal', name: 'Light & Quick',   dur: 720000, speed: 1.25, crit: 10, mpr: 2, slow: 0.75 },
  tart:    { slot: 'meal', name: 'Sugar Rush',      dur: 720000, spell: 1.4, mp: 0.3, mpr: 2.5 },
  burger:  { slot: 'meal', name: "Hunter's Feast",  dur: 720000, atk: 0.4, crit: 10, exp: 1.25 },
  pie:     { slot: 'meal', name: 'Grand Feast',     dur: 900000, atk: 0.3, hp: 0.3, armor: 6, crit: 10, exp: 1.4, regen: 0.0075, slow: 0.5 },
  leafsalad:   { slot: 'meal', name: 'Green Shield', dur: 720000, hp: 0.15, regen: 0.006, guard: 0.9 },
  orchardbowl: { slot: 'meal', name: 'Sunny Days',   dur: 720000, speed: 1.2, exp: 1.15, mpr: 1.5 },
  // the rare meals (Auto Feast leaves these for you to choose)
  moonbroth: { slot: 'meal', name: 'Moonlit',       dur: 1800000, rare: true, spell: 1.7, mp: 0.5, mpr: 3, regen: 0.01 },
  dragonfeast: { slot: 'meal', name: "Dragon's Might", dur: 1800000, rare: true, atk: 0.6, hp: 0.6, armor: 10, crit: 15, exp: 1.6, regen: 0.01, slow: 0.5 },
};
function mealText(F) {
  const pct = v => `+${Math.round(v * 100)}%`, mul = m => `${m >= 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`, out = [];
  if (F.atk) out.push(`${pct(F.atk)} ATK`);
  if (F.hp) out.push(`${pct(F.hp)} max HP`);
  if (F.mp) out.push(`${pct(F.mp)} max MP`);
  if (F.armor) out.push(`+${F.armor} DEF`);
  if (F.crit) out.push(`+${F.crit}% crit`);
  if (F.spell) out.push(`${mul(F.spell)} spell damage`);
  if (F.guard) out.push(`${mul(F.guard)} damage taken`);
  if (F.speed) out.push(`${mul(F.speed)} speed`);
  if (F.regen) out.push(`heal ${(F.regen * 100).toFixed(1).replace('.0', '')}% HP/s`);
  if (F.mpr) out.push(`×${F.mpr} MP regen`);
  if (F.exp) out.push(`${mul(F.exp)} EXP`);
  if (F.slow) out.push(`hunger drains ${F.slow === 0.5 ? 'half as fast' : `${Math.round((1 - F.slow) * 100)}% slower`}`);
  return out.join(' · ');
}
for (const id in MEAL_FX) { const I = ITEMS[id], F = MEAL_FX[id]; I.desc = `${I.desc} ${F.slot === 'meal' ? 'MEAL' : 'SNACK'} · ${F.name} for ${Math.round(F.dur / 60000)} min: ${mealText(F)}.`; }
// both slots merged into one effect (multipliers multiply, bonuses add); null when nothing is active
const FX_MUL = ['speed', 'spell', 'guard', 'mpr', 'exp', 'slow'];
function foodFx(pr) {
  const on = [pr.meal, pr.snack].filter(B => B && MEAL_FX[B.id] && B.ms > 0); if (!on.length) return null;
  const out = {};
  for (const B of on) for (const [k, v] of Object.entries(MEAL_FX[B.id])) {
    if (typeof v !== 'number' || k === 'dur') continue;
    out[k] = FX_MUL.includes(k) ? (out[k] || 1) * v : (out[k] || 0) + v;
  }
  return out;
}
// the stat part (ATK, HP, MP, DEF, crit) goes into profileStats, like relics
function mealStats(pr, st) {
  const F = foodFx(pr); if (!F) return;
  if (F.atk) st.atk = Math.round(st.atk * (1 + F.atk) * 10) / 10;
  if (F.hp) st.hp = Math.round(st.hp * (1 + F.hp));
  if (F.mp) st.mp = Math.round(st.mp * (1 + F.mp));
  if (F.armor) st.def = (st.def || 0) + F.armor;
  if (F.crit) st.crit = (st.crit || 0) + F.crit;
}
// the hero's active food buffs, refreshed every frame from the profile; when one runs out the stats are rebuilt
function mealTick(game, w, dt) {
  const pr = game.profile, p = w.player;
  for (const k of ['meal', 'snack']) {
    const B = pr[k]; if (!B) continue;
    if (!p.dead) B.ms -= dt;
    if (B.ms <= 0) { pr[k] = null; game.toast(`${MEAL_FX[B.id] ? MEAL_FX[B.id].name : 'Food buff'} wore off${k === 'meal' ? ' — cook another meal at home' : ''}`, '#c9c1a8'); game.refreshPlayer(); return; }
  }
  p.meal = foodFx(pr);
  p.mealMs = pr.meal ? pr.meal.ms : 0; p.snackMs = pr.snack ? pr.snack.ms : 0;
}
const addItem = (pr, id, n = 1) => { pr.items = pr.items || {}; pr.items[id] = (pr.items[id] || 0) + n; if (pr.items[id] <= 0) delete pr.items[id]; };
const itemCount = (pr, id) => (pr.items && pr.items[id]) || 0;
// the bag lists these with the goods: entries look like goods entries with it.home set
function homeGoodsEntries(pr) {
  return Object.keys(pr.items || {}).filter(id => ITEMS[id] && pr.items[id] > 0).map(id => ({ idx: 'h:' + id, n: pr.items[id], it: { name: ITEMS[id].name, tier: 0, sub: -1, cat: 9, lv: 0, home: id } }));
}
function useHomeItem(game, id) {
  const I = ITEMS[id], pr = game.profile, w = game.world, p = w && w.player;
  if (I.kind === 'seed') { game.toast(`${I.name}: plant them on a farm plot beside your home`, '#c8e8a0'); return false; }
  if (I.use) { game.toast(`${I.name}: ${I.use}`, '#c8e8a0'); return false; }
  if (I.kind === 'rare') { game.toast(`${I.name}: cook it in your kitchen, or sell it`, '#c8e8a0'); return false; }
  if (I.kind === 'crop' || I.kind === 'food' || I.kind === 'meal') {
    if ((pr.hunger ?? 80) >= 100 && !MEAL_FX[id]) { game.toast('You are full', '#c9c1a8'); return false; }   // anything with a buff can still be eaten
    pr.hunger = Math.min(100, (pr.hunger ?? 80) + I.hunger);
    const F = MEAL_FX[id];
    if (F) { pr[F.slot] = { id, ms: F.dur }; game.refreshPlayer(); }   // the new stats (max HP, ATK…) apply at once
    const pp = w && w.player;
    const frac = F && F.slot === 'meal' ? 0.3 : 0.1;
    if (pp && w) { const p = pp; heal(w, p, p.maxHp * frac); w.rings.push({ x: p.x, y: p.y, r: 22, t: 0, col: '#ffd27a' }); if (F) w.rings.push({ x: p.x, y: p.y, r: 34, t: -120, col: '#fff3b0' }); }
    // whatever you eat heals your hound by the same share of its HP (you share the snack)
    const dog = w && w.actors.find(a => a.pet && !a.heroPartner && !a.netOf && !a.dead), dogHurt = dog && dog.hp < dog.maxHp;
    if (dogHurt) { heal(w, dog, dog.maxHp * frac, true); floatText(w, dog.x, dog.y - 30, `+${Math.round(dog.maxHp * frac)} ♥`, '#ff9ab8', 7); w.rings.push({ x: dog.x, y: dog.y, r: 16, t: 0, col: '#ff9ab8' }); }
    game.toast((F ? `Ate ${I.name} — ${F.name} for ${Math.round(F.dur / 60000)} min: ${mealText(F)}` : `Ate ${I.name} — hunger ${Math.round(pr.hunger)}/100`) + (dogHurt ? ' · your hound feels better too' : ''), '#ffd27a');
    addItem(pr, id, -1); game.save();
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- hunger
// Drains one point every 10 s while you are out in the Wilds (black holes and rifts too) — a third as fast while you
// stand idle. Above 80 you are full
// (+5% damage); below 30 hungry (−15% damage); at 0 starving — no MP regeneration, and it gets worse the longer it
// lasts (STARVE): out of town you lose 10 HP every 3 s, and you deal 25% less damage; every 15 s more of starving
// adds 5 HP to each loss (up to 40) and 5% to the damage cut (up to 75%). Town is safe from the HP loss (the clock
// pauses there too), and starving wears you down until it kills you. Eating anything ends it.
// GENTLE HUNGER (2026-11-27, the user chose "slow and gentle"): full to empty in about 30 minutes of hunting (it took about 4),
// and starving only takes 10% off your damage: no HP loss, no getting worse (it cost 10-40 HP every 3 s and up to 75% damage)
const HUNGER = { drainMs: 18000, full: 80, hungry: 30, idleAfter: 3000, idleRate: 1 / 3, newLv: 6, newRate: 0.5 };   // idle: a third of the pace; a hero below Lv 6 (still learning the ropes) at half
const STARVE = { tickMs: 3000, hp: 0, hpUp: 0, hpMax: 0, cut: 0.1, cutUp: 0, cutMax: 0.1, stepMs: 15000 };
function hungerState(h) { return h <= 0 ? 'starving' : h < HUNGER.hungry ? 'hungry' : h >= HUNGER.full ? 'full' : 'ok'; }
const HUNGER_MUL = { hungry: 0.85, ok: 1, full: 1.05 };
const starveStage = pr => Math.floor((pr.starveMs || 0) / STARVE.stepMs);
const starveCut = pr => Math.min(STARVE.cutMax, STARVE.cut + STARVE.cutUp * starveStage(pr));   // share of damage lost
const starveHp = pr => Math.min(STARVE.hpMax, STARVE.hp + STARVE.hpUp * starveStage(pr));      // HP lost per tick
// Anything that restores health eases hunger too: potions, healing goods, the bed, the healer and inn. It fills
// HEAL_FEED points for a full heal (so a 30% potion gives +12). Returns the points gained, for the message.
const HEAL_FEED = 40;
function healFeeds(game, frac) {
  const pr = game.profile; if (!pr || !(frac > 0)) return 0;
  const before = pr.hunger ?? 80; pr.hunger = Math.min(100, before + Math.round(Math.min(1, frac) * HEAL_FEED));
  return Math.round(pr.hunger - before);
}
const fedNote = n => n > 0 ? ` · +${n} hunger` : '';
function hungerTick(game, w, dt) {
  const pr = game.profile, p = w.player; if (!pr || !p) return;
  if (pr.hunger == null) pr.hunger = 80;
  mealTick(game, w, dt);
  ripeTick(game, dt);
  const out = w.cave || w.rift || (w.overworld && !inTown(p.x));
  // idle (not moving or fighting for 3 s): hunger drains at a third of the pace
  const moved = Math.abs(p.x - (p.hungerX ?? p.x)) + Math.abs(p.y - (p.hungerY ?? p.y)) > 0.3 || p.state !== 'free';
  p.hungerX = p.x; p.hungerY = p.y; p.idleT = moved ? 0 : (p.idleT || 0) + dt;
  const idle = p.idleT > HUNGER.idleAfter;
  if (out && !p.dead) {
    pr.hungerAcc = (pr.hungerAcc || 0) + dt * (idle ? HUNGER.idleRate : 1) * ((p.meal && p.meal.slow) || 1) * ((pr.lv || 1) < HUNGER.newLv ? HUNGER.newRate : 1);
    while (pr.hungerAcc >= HUNGER.drainMs) {
      pr.hungerAcc -= HUNGER.drainMs; pr.hunger = Math.max(0, pr.hunger - 1);
      if (pr.hunger === HUNGER.hungry - 1) game.toast('Your stomach growls… eat something (press B for MEAL TIME)', '#ffb07a');
      if (pr.hunger === 0) game.toast('Starving: your blows are a little weaker until you eat', '#ffb07a');
    }
  }
  const st = hungerState(pr.hunger);
  p.starving = st === 'starving';
  if (!p.starving) { pr.starveMs = 0; pr.starveAcc = 0; pr.starveWarned = false; p.hungerMul = HUNGER_MUL[st]; return; }
  p.hungerMul = 1 - starveCut(pr);
  if (!out || p.dead) return;
  const before = starveStage(pr);
  pr.starveMs = (pr.starveMs || 0) + dt; pr.starveAcc = (pr.starveAcc || 0) + dt;
  if (starveHp(pr) > 0 && starveStage(pr) > before) game.toast(`Starving worse — ${Math.round(starveCut(pr) * 100)}% weaker, −${starveHp(pr)} HP every 3 s`, '#ff6a5a');
  while (starveHp(pr) > 0 && pr.starveAcc >= STARVE.tickMs && !p.dead) {
    pr.starveAcc -= STARVE.tickMs;
    const n = starveHp(pr);
    p.hp = Math.max(0, p.hp - n);
    floatText(w, p.x, p.y - 40, '-' + n, '#ff6a5a', 9);
    w.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: '#ff5a3a' });
    if (p.hp <= p.maxHp * 0.2 && !pr.starveWarned) { pr.starveWarned = true; game.toast('Starving to death — eat something now!', '#ff6a5a'); }
  }
}

// ---------------------------------------------------------------- farm (six plots beside the home, in the village)
// A planted seed only grows while its soil is wet. Watering (Enter on a dry plot) uses one fill of your watering can
// and keeps the soil wet for a while; refill the can at the lake shore south of the farm. `grow` is how long a crop must spend
// growing, not wall-clock time: a plot left dry grows at a quarter of the pace. One watering lasts 12 minutes (more with
// Deep Soak), so you can water, go hunting, and come back to ripe crops. A plot is rough ground (null) until you till it
// ({ tilled: true }), then holds a crop: { tilled, crop, grown (ms), t (last tally), wet (until) }; a harvest leaves it
// rough again. The soil is the Cute Fantasy farmland autotile (assets/farm_tiles.png, tools/build_farm_tiles.py).
// RARE CROPS (`long`) take real days on the clock, so Green Thumb and a full field don't hurry them. One watering lasts
// a whole day (LONG_WET): skip a day and that day counts for a quarter, so it comes up late but never dies.
D.farmTiles = 'assets/farm_tiles.png';   // three 3x3 autotiles side by side: tilled, wet, rough
const CROPS = {
  wheat: { grow: 300000, yield: [3, 5], col: '#f2c84a' }, carrot: { grow: 480000, yield: [3, 4], col: '#f07a1a' },
  tomato: { grow: 720000, yield: [3, 4], col: '#e0281e' }, berry: { grow: 600000, yield: [3, 5], col: '#ff4a5a' },
  pumpkin: { grow: 1200000, yield: [2, 3], col: '#f08a20' },
  lettuce: { grow: 240000, yield: [3, 5], col: '#e8ffa8' }, nectarine: { grow: 900000, yield: [2, 3], col: '#ffa47a' },
  moonflower: { grow: 3 * 864e5, yield: [2, 3], col: '#bfe0ff', long: true, xp: 150 }, dragonfruit: { grow: 7 * 864e5, yield: [1, 2], col: '#ff3a8a', long: true, xp: 400 },
};
// Farming stats: one point per Farm Level, spent at the Farm Board. Farm XP comes from planting, watering and harvests.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): the old list had three watering skills, two growth
// skills and two yield rolls. Now eight farming skills that each do something different, then the two HOME ones. The ids
// thumb / can / soak / harvest are kept (other files read sk.soak through wetMs, pet.js reads sk.autoEat); spout and saver
// were folded into can and harvest. cost(l) = Farm Points for the next level (default 1). Saves from before are refunded
// once (farmer(), FARM_SK_V).
const FARM_SKILLS = {
  thumb:   { name: 'Green Thumb',   icon: 43, max: 10, desc: l => `Crops grow ${l * 10}% faster` },
  can:     { name: 'Watering Can',  icon: 23, max: 9,  desc: l => `Holds ${4 + l} waterings · each waters ${1 + 2 * canReach(l)} plot${canReach(l) ? 's in a row' : ''}` },
  soak:    { name: 'Rain Charm',    icon: 35, max: 5,  desc: l => `Soil stays wet ${Math.round(wetMs(l) / 60000)} min${l >= 5 ? ' · morning rain waters every plot' : ''}` },
  harvest: { name: 'Rich Harvest',  icon: 0,  max: 10, desc: l => `+1 crop ${l * 10}% · +2 crops ${l * 4}% · seeds back ${25 + l * 7}%` },
  seed:    { name: 'Auto Seed',     icon: 5,  max: 2,  cost: l => 2 + l, desc: l => !l ? 'Off' : l === 1 ? 'Replants a plot from your bag as you harvest it' : 'Replants plots you or Auto Harvest pick' },
  sprink:  { name: 'Auto Water',    icon: 36, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `Sprinklers every ${sprinkMin(l)} min water ${l >= 5 ? 'every dry plot' : `${sprinkPlots(l)} dry plots`}` },
  reap:    { name: 'Auto Harvest',  icon: 27, max: 3,  cost: l => 2 + l, desc: l => ['Off', 'Picks ripe crops as you walk past', 'Picks the whole field when near it or home', 'Also gathers all ripe crops each game morning'][l] },
  gold:    { name: 'Golden Crops',  icon: 21, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `${l * 3}% a harvest has a gold-star crop: 3x its price in G` },
  hound:   { name: 'Loyal Hound',   npc: '100', home: true, max: 1, desc: l => l ? 'Your dog fights at your side (N)' : 'Grandpa brings your dog back: it fights, casts a card' },
  autoEat: { name: 'Auto Feast',    icon: 11, home: true, max: 5, desc: l => !l ? 'Off' : `Eats below ${autoEatAt(l)} hunger${l >= 5 ? ', keeps SNACK + MEAL up' : l >= 3 ? ', keeps SNACK up' : ''}` },
};
const farmSkCost = (k, l) => (FARM_SKILLS[k].cost ? FARM_SKILLS[k].cost(l) : 1);
// Watering Can: every third level the fill reaches one more plot each side (lv 3, 6, 9: 3, 5, 7 plots)
const canReach = l => Math.min(3, Math.floor((l || 0) / 3));
// Auto Water: minutes between sprinkles, and how many dry plots each one waters (level 5: all of them)
const sprinkMin = l => [0, 5, 4, 3, 3, 2][l] || 2;
const sprinkPlots = l => [0, 3, 5, 8, 12, 999][l] || 0;
const FARM_SK_V = 2;
const autoEatAt = l => 10 + l * 10;
// AUTO FEAST (Farm Board skill): once a second, out in the world, eat something when hunger runs low — the plain food
// that fills you best without going far past full (meals are saved for their buffs) — and from level 3 keep the SNACK
// buff running, from level 5 the MEAL buff too, with the best one you carry.
function autoEatTick(game, w, dt) {
  game.autoEatT = (game.autoEatT || 0) + dt; if (game.autoEatT < 1000) return; game.autoEatT = 0;
  const pr = game.profile, L = (pr.farmer && pr.farmer.sk && pr.farmer.sk.autoEat) || 0, p = w.player;
  if (!L || !p || p.dead || game.menu) return;
  const have = Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind) && !(MEAL_FX[id] && MEAL_FX[id].rare));
  const eat = id => { if (useHomeItem(game, id)) game.toast(`Auto Feast: ate ${ITEMS[id].name}`, '#b8ff8a'); };
  const hu = pr.hunger ?? 80;
  if (hu < autoEatAt(L)) {
    const plain = have.filter(id => !MEAL_FX[id] || MEAL_FX[id].slot === 'snack');
    const pickBest = plain.sort((a, b) => Math.abs(100 - hu - ITEMS[a].hunger) - Math.abs(100 - hu - ITEMS[b].hunger))[0];
    if (pickBest) { eat(pickBest); return; }
  }
  for (const [slot, need] of [['snack', 3], ['meal', 5]]) {
    if (L < need || (pr[slot] && pr[slot].ms > 0)) continue;
    const best = have.filter(id => MEAL_FX[id] && MEAL_FX[id].slot === slot).sort((a, b) => MEAL_FX[b].dur - MEAL_FX[a].dur || ITEMS[b].sell - ITEMS[a].sell)[0];
    if (best) { eat(best); return; }
  }
}
const wetMs = l => 720000 + (l || 0) * 120000, DRY_GROW = 0.25, LONG_WET = 864e5;
const farmXpNeed = lv => 20 + lv * 15;
function farmer(pr) {
  const F = pr.farmer = pr.farmer || { lv: 1, xp: 0, pts: 0, sk: {}, water: 4, skv: FARM_SK_V };
  F.sk = F.sk || {};
  // (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): a save from before the new skill list gets every
  // point it spent on farming skills back (Loyal Hound and Auto Feast are unchanged and stay), and one message says so
  // (farmSkillTick). Growth so far is tallied at the old Green Thumb speed first.
  if (F.skv !== FARM_SK_V) {
    F.skv = FARM_SK_V;
    for (const P of pr.farm || []) if (P && P.crop && CROPS[P.crop] && P.t != null) settlePlot(P, pr);
    let back = 0;
    for (const k of ['thumb', 'soak', 'can', 'spout', 'harvest', 'saver']) { back += F.sk[k] || 0; F.sk[k] = 0; }
    delete F.sk.spout; delete F.sk.saver;
    if (back) { F.pts = (F.pts || 0) + back; F.renewed = 1; }
    F.water = Math.min(F.water ?? 4, 4);
  }
  for (const k in FARM_SKILLS) F.sk[k] = F.sk[k] || 0;
  return F;
}
const canCap = pr => 4 + farmer(pr).sk.can;
// a full field (15+ of the 21 plots growing) grows 30% faster on top of Green Thumb
const fullField = pr => (pr.farm || []).filter(P => P && P.crop).length >= 15;
const growMul = pr => (1 + farmer(pr).sk.thumb * 0.1) * (fullField(pr) ? 1.3 : 1);
// Reasons to farm, besides food and gold:
//  · FARMER'S BLESSING — every Farm Level past the first: +1% max HP and +0.5% ATK, for good
//  · GOLDEN HARVEST — about 1 harvest in 16 also turns up a monster card (rank grows with Farm Level)
//  · FARM ORDERS — the Farm Board always has an order up (deliver N of a crop) paying gold, coins and Farm XP
function farmStats(pr, st) {
  const lv = (pr.farmer && pr.farmer.lv || 1) - 1; if (lv <= 0) return;
  st.hp = Math.round(st.hp * (1 + lv * 0.01)); st.atk = Math.round(st.atk * (1 + lv * 0.005) * 10) / 10;
}
const blessingText = lv => `Farmer's Blessing: +${lv - 1}% max HP, +${((lv - 1) * 0.5).toFixed(1).replace('.0', '')}% ATK`;
function farmOrder(pr) {
  const F = farmer(pr);
  if (!F.order) {
    const crop = pick(Object.keys(CROPS).filter(k => !CROPS[k].long)), n = 4 + Math.min(10, Math.floor(F.lv / 2)) + randi(0, 2), I = ITEMS[crop];
    F.order = { crop, n, gold: Math.round(n * I.sell * 2.5), coins: 1 + Math.floor(F.lv / 4), xp: 10 + n * 2 };
  }
  return F.order;
}
function deliverOrder(game) {
  const pr = game.profile, F = farmer(pr), O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0;
  if (have < O.n) { game.toast(`Order: ${O.n} × ${ITEMS[O.crop].name} — you have ${have}`, '#ff8a8a'); return; }
  addItem(pr, O.crop, -O.n); seasonGain(game, SEASON.pts.order); pr.gold = (pr.gold || 0) + O.gold; pr.coins = (pr.coins || 0) + O.coins; F.order = null;
  game.toast(`Order delivered! +${O.gold} G · +${O.coins} coin${O.coins > 1 ? 's' : ''} · +${O.xp} Farm XP`, '#ffd23f');
  farmXp(game, O.xp); game.save();
}
function farmXp(game, n) {
  const F = farmer(game.profile); F.xp += n;
  let up = false;
  while (F.xp >= farmXpNeed(F.lv)) {
    F.xp -= farmXpNeed(F.lv); F.lv++; F.pts++; up = true;
    game.toast(`Farm Level ${F.lv}! +1 farming point · ${blessingText(F.lv)}`, '#b8ff8a');
  }
  if (up) game.refreshPlayer();   // the blessing's HP and ATK apply at once
  if (up && !F.sk.hound && typeof tipEvent === 'function') tipEvent(game, 'dog');   // how to get the dog
}
// every farm plot in the world: Hearthvale's first (saves keep their plot numbers), then each outpost town's
let FARM_PLOTS = null;
const farmPlots = () => FARM_PLOTS || (FARM_PLOTS = [
  ...VILLAGE.plots.map(([px, py]) => ({ x: TOWN_OX + (px + 1) * T, y: TOWN_OY + (py + 1) * T, town: null })),
  ...OUTPOSTS.flatMap(O => O.plots.map(c => ({ x: c.x, y: c.y, town: O.i })))]);
const plotCentre = i => farmPlots()[i];
const plotLocked = (pr, i) => { const t = farmPlots()[i].town; return t != null && !ownsTownHome(pr, t); };
// the wells of the outpost farms (Hearthvale's is VILLAGE.well)
const nearTownWell = w => w.overworld && !w.interior && OUTPOSTS.some(O => Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26);
const spotAt = ([bx, by]) => ({ x: TOWN_OX + bx * T + 8, y: TOWN_OY + by * T + 12 });
function farmOf(pr) {
  pr.farm = pr.farm || farmPlots().map(() => null);
  while (pr.farm.length < farmPlots().length) pr.farm.push(null);   // the farm grew (more plots, the outpost farms): older saves get them
  pr.farm.forEach((P, i) => { if (P && P.t0 != null) pr.farm[i] = { tilled: true, crop: P.crop, grown: Math.min(CROPS[P.crop].grow, Date.now() - P.t0), t: Date.now(), wet: 0 }; });   // older saves
  return pr.farm;
}
// growth so far, counting only the time the soil has been wet since the last tally
const plotMul = (P, pr) => (CROPS[P.crop].long ? 1 : growMul(pr)) * (P.fert ? CRAFT.fertGrow : 1);   // (fertilized soil grows faster: craft.js)
function plotGrown(P, pr, now = Date.now()) {
  const wet = Math.max(0, Math.min(now, P.wet) - P.t), dry = Math.max(0, now - Math.max(P.t, P.wet));
  return P.grown + (wet + dry * DRY_GROW) * plotMul(P, pr);
}
function settlePlot(P, pr) { const now = Date.now(); P.grown = plotGrown(P, pr, now); P.t = now; }
function plotProgress(P, pr) { return P ? Math.min(1, plotGrown(P, pr) / CROPS[P.crop].grow) : 0; }
const plotWet = P => Date.now() < P.wet;
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const timeLeft = ms => ms >= 864e5 ? `${Math.floor(ms / 864e5)}d ${Math.floor(ms % 864e5 / 36e5)}h` : ms >= 36e5 ? `${Math.floor(ms / 36e5)}h ${Math.floor(ms % 36e5 / 6e4)}m` : mmss(ms);
function nearPlot(w) {
  if (!w.overworld) return -1;
  const p = w.player; let best = -1, bd = 26;
  farmPlots().forEach((c, i) => { if (Math.abs(c.x - p.x) > 40) return; const d = Math.hypot(p.x - c.x, p.y - c.y - 4); if (d < bd) { bd = d; best = i; } });
  return best;
}
const nearSpot = (w, spot) => { if (!w.overworld) return false; const c = spotAt(spot); return Math.hypot(w.player.x - c.x, w.player.y - c.y) < 26; };
function plotInteract(game, i) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world;
  if (plotLocked(pr, i)) { const O = OUTPOSTS[c.town]; game.toast(`This field belongs to the house for sale in ${O.name} (${fmtG(O.price)}) — buy it to farm here`, '#ffd27a'); return; }
  if (!plotOpen(pr, i)) { game.toast('This plot is locked. Unlock it at the Farm Board', '#ffd27a'); return; }
  if (!P) {   // till the rough ground: this plot and the rough plots next to it in the same row of the same field (one press per row)
    const row = [i];
    for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) { const cj = farmPlots()[j]; if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || farm[j] || plotLocked(pr, j) || !plotOpen(pr, j)) break; row.push(j); }
    for (const j of row) { farm[j] = { tilled: true }; const cj = farmPlots()[j]; for (let k = 0; k < 4; k++) w.rings.push({ x: cj.x + (k % 2 ? 9 : -9), y: cj.y + (k < 2 ? -6 : 8), r: 9, t: -k * 60, col: '#c88a5a' }); }
    farmXp(game, row.length); game.save();
    game.toast(row.length > 1 ? `Tilled ${row.length} plots — now plant some seeds (Enter, or R in the seed list for the whole row)` : 'Tilled the soil — now plant some seeds (Enter)', '#d8a070');
    return;
  }
  if (!P.crop) { game.openMenu(plantMenu(i)); return; }
  const k = plotProgress(P, pr), grow = CROPS[P.crop].grow;
  if (k >= 1) { harvestPlot(game, i); return; }
  const left = (grow - plotGrown(P, pr)) / plotMul(P, pr);
  if (plotWet(P)) { game.toast(`${ITEMS[P.crop].name} — ${timeLeft(left)} of growing left · soil wet for ${timeLeft(P.wet - Date.now())}`, '#c8e8a0'); return; }
  if (F.water <= 0) { game.toast('Your watering can is empty — refill it at the lake shore, just south of the farm', '#9fd8ff'); return; }
  settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(F.sk.soak)); F.water--;
  // WATERING CAN (Farm Board skill): the same fill also waters up to canReach dry, growing plots on each side, in the same row
  // of the same field, stopping at a gap (rough ground, an empty, wet, ripe or locked plot)
  let more = 0;
  for (const dir of [-1, 1]) for (let s = 1; s <= canReach(F.sk.can); s++) {
    const j = i + dir * s, Q = farm[j], cj = farmPlots()[j];
    if (!Q || !Q.crop || !cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || plotLocked(pr, j) || !plotOpen(pr, j) || plotWet(Q) || plotProgress(Q, pr) >= 1) break;
    settlePlot(Q, pr); Q.wet = Date.now() + (CROPS[Q.crop].long ? LONG_WET : wetMs(F.sk.soak)); more++;
    w.rings.push({ x: cj.x, y: cj.y, r: 14, t: -60 * s, col: '#7ac8ff' });
  }
  farmXp(game, 1 + more); game.save();
  game.toast(`Watered the ${ITEMS[P.crop].name.toLowerCase()}${more ? ` and ${more} more` : ''} · can ${F.water}/${canCap(pr)}`, '#9fd8ff');
  w.rings.push({ x: c.x, y: c.y, r: 18, t: 0, col: '#7ac8ff' }, { x: c.x, y: c.y, r: 10, t: -100, col: '#ffffff' });
}
// HARVEST ONE PLOT (Enter on a ripe plot, the row harvest in farmrow.js, a friend's help in netfarm.js, and Auto Harvest with
// auto = true: no per-plot message or save, the caller sums them up). Returns how many crops went into the bag.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): Rich Harvest (extra crops and seeds back in
// one track), Golden Crops and Auto Seed are rolled here. The harvest message keeps its exact wording: farmrow.js reads it.
function harvestPlot(game, i, auto = false) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world, crop = P.crop, grow = CROPS[crop].grow;
  const onMap = !!(w && w.overworld && !w.interior), note = farmNote(game);
  const [a, b] = CROPS[crop].yield, sk = F.sk, r = Math.random();
  let n = a + Math.floor(Math.random() * (b - a + 1));
  if (r < sk.harvest * 0.04) n += 2; else if (r < sk.harvest * 0.14) n += 1;
  if (built(pr, 'silo')) n++;
  if (P.fert) n++;
  // a better hoe from the Workshop turns up more
  if (Math.random() < hoeBonus(pr)) n++;
  // the soil stays tilled: plant again straight away
  addItem(pr, crop, n); seasonHarvest(game, crop); farm[i] = { tilled: true };
  let extra = '';
  if (!CROPS[crop].long && Math.random() < 0.25 + sk.harvest * 0.07) { const sid = 'seed_' + crop, m = 1 + (Math.random() < 0.3); addItem(pr, sid, m); extra = ` + ${m} ${ITEMS[sid].name}`; }
  // GOLDEN CROPS: a gold-star crop, bought on the spot for three times its price (paid in gold, so no new item kind)
  if (sk.gold && Math.random() < sk.gold * 0.03) {
    const g = ITEMS[crop].sell * 3; pr.gold = (pr.gold || 0) + g; note.gold += g; note.goldN++;
    if (onMap) for (let k = 0; k < 2; k++) w.rings.push({ x: c.x, y: c.y, r: 12 + k * 8, t: -k * 80, col: '#ffd23f' });
  }
  // AUTO SEED: the same crop goes straight back in from a matching seed in your bag
  if (sk.seed >= (auto ? 2 : 1) && autoReplant(game, i, crop)) note.seed[crop] = (note.seed[crop] || 0) + 1;
  if (!auto) {
    // (today's market crop sells for double: farmrow.js)
    const hot = typeof marketCrop === 'function' && marketCrop() === crop;
    game.toast(`Harvested ${n} × ${ITEMS[crop].name}${extra}! (${hot ? `worth ${n * ITEMS[crop].sell * MARKET.mul} G at the store today: in demand!` : `worth ${n * ITEMS[crop].sell} G, or cook it`})`, '#8fffb0');
  }
  // GOLDEN HARVEST: a monster card turns up in the soil
  if (Math.random() < 0.06 + sk.harvest * 0.005) {
    const zi = Math.min(ZONES.length - 1, Math.floor(F.lv / 5)), pool = ZONES[zi].mobs.filter(id => D.monsters[id]);
    game.pickup({ kind: 'card', item: makeCard(pick(pool), Math.min(9, 1 + Math.floor(F.lv / 3))) });
    game.toast('GOLDEN HARVEST! A card was buried in the soil', '#ffd23f');
    if (onMap) for (let k = 0; k < 3; k++) w.rings.push({ x: c.x, y: c.y, r: 16 + k * 10, t: -k * 90, col: '#ffd23f' });
  }
  farmXp(game, CROPS[crop].xp || 3 + Math.round(grow / 60000) * 2);
  if (!auto) game.save();
  if (onMap) w.rings.push({ x: c.x, y: c.y, r: 20, t: 0, col: '#8fffb0' });
  return n;
}
// AUTO SEED's planting: plantRow's own plot and fertilizer, from a seed_<crop> in the bag. With KEEP 1 on (the Farm Board
// toggle) the last seed of a kind is never used.
function autoReplant(game, i, crop) {
  const pr = game.profile, F = farmer(pr), sid = 'seed_' + crop;
  if (!ITEMS[sid] || ITEMS[sid].crop !== crop || plotLocked(pr, i) || !plotOpen(pr, i)) return false;
  if (itemCount(pr, sid) <= (F.keepSeed ? 1 : 0)) return false;
  addItem(pr, sid, -1);
  const fresh = farmOf(pr)[i] = { tilled: true, crop, grown: 0, t: Date.now(), wet: 0 };
  fertilize(pr, fresh); farmXp(game, 2);
  return true;
}
// what Auto Seed and Golden Crops did since the last second, told once (a whole row harvest gives one message, not one a plot)
const farmNote = game => game.farmNote || (game.farmNote = { seed: {}, gold: 0, goldN: 0 });
function farmNoteFlush(game) {
  const N = game.farmNote; if (!N) return; game.farmNote = null;
  const sn = Object.values(N.seed).reduce((t, v) => t + v, 0);
  if (sn) game.toast(`Replanted ${sn}: ${Object.entries(N.seed).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0');
  if (N.goldN) game.toast(`Golden Crops! ${N.goldN} gold-star crop${N.goldN > 1 ? 's' : ''} sold for ${N.gold} G`, '#ffd23f');
}
// THE FARM SKILLS THAT WORK ON THEIR OWN, once a second wherever you are (from ripeTick):
//   RAIN CHARM at its top level: a light rain waters every growing plot once each game morning
//   AUTO WATER: every few minutes the sprinklers water the dry, growing plots
//   AUTO HARVEST: ripe crops go into your bag as you walk past (lv 1), from the whole field when you are at it or at home
//   (lv 2), and every ripe crop anywhere once each game morning (lv 3)
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc")
function farmSkillTick(game) {
  const pr = game.profile, F = farmer(pr), sk = F.sk, w = game.world, now = Date.now(), day = pr.day || 0;
  if (F.renewed) { delete F.renewed; game.toast('Farm skills were renewed — your points are back', '#b8ff8a'); game.save(); }
  if (!pr.farm) { farmNoteFlush(game); return; }
  const open = i => !plotLocked(pr, i) && plotOpen(pr, i);
  const growing = (P, i) => P && P.crop && CROPS[P.crop] && open(i) && plotProgress(P, pr) < 1;
  const water = P => { settlePlot(P, pr); P.wet = Math.max(P.wet || 0, now + (CROPS[P.crop].long ? LONG_WET : wetMs(sk.soak))); };
  let saved = false;
  if (sk.soak >= FARM_SKILLS.soak.max && F.rainDay !== day && typeof dayPhase === 'function' && dayPhase(pr) < DAY.dusk) {
    F.rainDay = day; let n = 0;
    pr.farm.forEach((P, i) => { if (growing(P, i)) { water(P); n++; } });
    if (n) { game.toast(`Rain Charm: a light morning rain watered ${n} plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }
  }
  if (sk.sprink) {
    if (!F.sprinkAt || F.sprinkAt > now + 6e5) F.sprinkAt = now + sprinkMin(sk.sprink) * 60000;
    if (now >= F.sprinkAt) {
      F.sprinkAt = now + sprinkMin(sk.sprink) * 60000; let n = 0;
      pr.farm.forEach((P, i) => { if (n < sprinkPlots(sk.sprink) && growing(P, i) && !plotWet(P)) { water(P); n++; } });
      if (n) { game.toast(`The sprinklers watered ${n} dry plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }
    }
  }
  if (sk.reap) {
    const p = w && w.player, onMap = !!(w && w.overworld && !w.interior && p), home = !!(w && w.home), morning = sk.reap >= 3 && F.reapDay !== day;
    if (morning) F.reapDay = day;
    const pickIt = [];
    pr.farm.forEach((P, i) => {
      if (!P || !P.crop || !CROPS[P.crop] || !open(i) || plotProgress(P, pr) < 1) return;
      const c = plotCentre(i), near = onMap && Math.hypot(p.x - c.x, p.y - c.y) < (sk.reap >= 2 ? 260 : 40);
      if (near || morning || (sk.reap >= 2 && home)) pickIt.push(i);
    });
    if (pickIt.length) {
      const got = {};
      for (const i of pickIt) { const crop = pr.farm[i].crop; got[crop] = (got[crop] || 0) + harvestPlot(game, i, true); }
      game.toast(`Auto Harvest: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')} into your bag`, '#8fffb0');
      saved = true;
    }
  }
  farmNoteFlush(game);
  if (saved) game.save();
}
// When a planted crop ripens (checked once a second, wherever you are), say so — a message and the CROPS READY tip.
function ripeTick(game, dt) {
  game.ripeT = (game.ripeT || 0) + dt; if (game.ripeT < 1000) return; game.ripeT = 0;
  const pr = game.profile;
  // the self-working farm skills and the renewed-skills message (2026-12-09)
  farmSkillTick(game);
  if (!pr.farm) return;
  millTick(pr);
  const ripe = [];
  pr.farm.forEach(P => { if (P && P.crop && !P.told && plotProgress(P, pr) >= 1) { P.told = true; ripe.push(ITEMS[P.crop].name.toLowerCase()); } });
  if (!ripe.length) return;
  const names = [...new Set(ripe)].join(', ');
  game.toast(`Ripe at the farm: ${names} — harvest with Enter on a plot`, '#8fffb0');   // (no 'is / are' to get wrong: 'your wheat are ripe')
  if (pr.tips) delete pr.tips.ripe;   // this tip comes back every harvest
  tipEvent(game, 'ripe'); game.save();
}
// the lake along the town's south edge: anywhere on its shore row, Enter fills the watering can
// someone townInteract would talk to (the same 30 px reach): the lake shore's watering can gives way to them (not your
// own partner or pet, who follow you everywhere)
const nearTalker = w => w.actors.some(a => a.role && a.role !== 'partner' && !a.away && !a.pet && Math.hypot(a.x - w.player.x, a.y - w.player.y) < 30);
function nearLake(w) {
  if (!w.overworld || !inTown(w.player.x)) return false;
  return w.player.y >= TOWN_OY + VILLAGE.shoreY * T + 4;   // (the grass shore above the low cliff, or out on the pier)
}
function lakeInteract(game) {
  const pr = game.profile, F = farmer(pr), cap = canCap(pr), p = game.world.player;
  if (F.water >= cap) { game.toast(`Watering can already full (${cap}/${cap})`, '#9fd8ff'); return; }
  F.water = cap; game.save();
  game.toast(`Filled the watering can · ${cap}/${cap}`, '#9fd8ff');
  game.world.rings.push({ x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 14, t: 0, col: '#7ac8ff' }, { x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 8, t: -90, col: '#ffffff' });
}
// growing crops: four plants per plot — sprout, leafy, flowering, then the crop itself shows and sparkles when ripe.
// Wet soil uses the darker soil tile; a dry plot with something growing shows a bobbing water drop.
function drawFarm(w, now) {
  const pr = window.GAME && GAME.profile; if (!pr || !w.overworld) return;
  const farm = farmOf(pr), atFurniture = nearSpot(w, VILLAGE.board) || nearCamp(w, 'chest') || nearCamp(w, 'fire') || nearSpot(w, VILLAGE.well) || nearTownWell(w) || nearTownBoard(w), near = atFurniture ? -1 : nearPlot(w), F = farmer(pr);   // Enter opens the board / chest first
  { const b = spotAt(VILLAGE.board); drawFarmBoard(F, b.x, b.y); } for (const O of OUTPOSTS) { const b = townBoard(O); if (Math.abs(b.x - w.player.x) < 460) drawFarmBoard(F, b.x, b.y); } for (const S of campSpots()) if (Math.abs(S.fire.x - w.player.x) < 460) { drawPantryChest(S.chest); drawCampfire(S.fire, performance.now()); }
  farmPlots().forEach((c, i) => {
    if (Math.abs(c.x - w.player.x) > 460 || Math.abs(c.y - w.player.y) > 300) return;   // (only the field you can see)
    const P = farm[i];
    if (!plotOpen(pr, i)) ctx.globalAlpha = 0.38;
    drawSoil(c.x - T, c.y - T, !P ? 2 : P.crop && plotWet(P) ? 1 : 0); ctx.globalAlpha = 1;
    if (P && P.crop) {
      const k = plotProgress(P, pr), stage = k >= 1 ? 3 : Math.floor(k * 3), col = CROPS[P.crop].col, wet = plotWet(P);
      for (let j = 0; j < 4; j++) {
        const x = c.x - 8 + (j % 2) * 16, y = c.y - 4 + Math.floor(j / 2) * 14, sway = Math.sin(now / 600 + j) * 0.8;
        ctx.fillStyle = '#2a7a1a'; ctx.fillRect(Math.round(x), y - 2 - stage * 2, 1, 3 + stage * 2);
        ctx.fillStyle = '#4ab83a';
        if (stage >= 0) { ctx.fillRect(Math.round(x - 2 + sway), y - 3 - stage * 2, 2, 1); ctx.fillRect(Math.round(x + 1 + sway), y - 4 - stage * 2, 2, 1); }
        if (stage >= 1) { ctx.fillStyle = '#5ad04a'; ctx.fillRect(Math.round(x - 3 + sway), y - 5 - stage, 3, 2); ctx.fillRect(Math.round(x + 1 + sway), y - 6 - stage, 3, 2); }
        if (stage >= 2) { ctx.fillStyle = stage >= 3 ? col : '#ffffff'; ctx.fillRect(Math.round(x - 1 + sway), y - 9 - stage, 3, 3); }
      }
      if (k >= 1) gleam(c.x + 10, c.y - 16 + Math.sin(now / 300 + i) * 2, 3, '#fff6c8', 0.9);
      else if (!wet) waterDrop(c.x, c.y - 20 + Math.sin(now / 280 + i) * 1.5);
    }
    if (near === i) {
      const label = plotLocked(pr, i) ? `For sale with the house · ${fmtG(OUTPOSTS[c.town].price)}` : !plotOpen(pr, i) ? 'Locked · unlock at the Farm Board' : !P ? 'Enter: till the soil' : !P.crop ? 'Enter: plant' : plotProgress(P, pr) >= 1 ? 'Enter: harvest' : !plotWet(P) ? `Enter: water  (can ${F.water}/${canCap(pr)})`
        : `${ITEMS[P.crop].name} · ${timeLeft((CROPS[P.crop].grow - plotGrown(P, pr)) / plotMul(P, pr))}`;
      text(label, c.x, c.y - 30, '#ffffff', 7);
    }
  });
  if (nearLake(w) && nearPlot(w) < 0 && !nearTalker(w)) text(`Enter: fill watering can  (${F.water}/${canCap(pr)})`, w.player.x, w.player.y - 38, '#9fe8ff', 7);
  { const c = nearCamp(w, 'fire'); if (c) text('Enter: Campfire (roast food)', c.x, c.y - 42, '#ffc890', 7); }
  if (nearSpot(w, VILLAGE.well)) { const c = spotAt(VILLAGE.well); text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, c.x, c.y - 40, '#9fd8ff', 7); }
  for (const O of OUTPOSTS) if (Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26) text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, O.well.x, O.well.y - 40, '#9fd8ff', 7);
  { const c = nearCamp(w, 'chest'), n = pantryCount(pr); if (c) text(`Enter: My Chest${n ? `  (${n} stored)` : ''}`, c.x, c.y - 30, '#ffe9a8', 7); }
  { const O = nearTownBoard(w), c = O ? townBoard(O) : nearSpot(w, VILLAGE.board) ? spotAt(VILLAGE.board) : null; if (c) text(`Enter: Farm Board${F.pts ? `  (${F.pts} point${F.pts > 1 ? 's' : ''} to spend!)` : ''}`, c.x, c.y - 36, F.pts ? '#b8ff8a' : '#ffffff', 7); }
}
// a 2x2-tile plot of soil: the four corner tiles of the chosen 3x3 farmland autotile
function drawSoil(x, y, v) {
  const im = img(D.farmTiles); if (!im || !im.complete || !im.naturalWidth) return;
  x = Math.round(x); y = Math.round(y);
  ctx.drawImage(soilArt(im, x, y, v), x, y);
}
// each plot is built once on its own canvas: the soil, then its edge bitten away for real, so the lawn around it shows
// through whatever colour it is (a painted fringe of grass never quite matched it and left a square outline)
const SOIL_ART = new Map();
function soilArt(im, x, y, v) {
  const key = `${x}|${y}|${v}`; let c = SOIL_ART.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [sx, sy, dx, dy] of [[0, 0, 0, 0], [32, 0, 16, 0], [0, 32, 0, 16], [32, 32, 16, 16]]) g.drawImage(im, v * 48 + sx, sy, 16, 16, dx, dy, 16, 16);
  g.translate(-x, -y); soilFringe(g, x, y, 32); SOIL_ART.set(key, c); return c;
}
// the grass eats into the soil's edge: ragged bites, rounded corners, a few blades poking over the rim and a damp band
// just inside, so a plot sits in the lawn instead of on top of it
const GRASS_DK = '#8fd860', SOIL_DAMP = 'rgba(150,80,40,0.35)';
function soilFringe(g, x, y, s) {
  const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) % 1000 / 1000; };
  g.fillStyle = SOIL_DAMP; g.fillRect(x + 2, y + 2, s - 4, 1); g.fillRect(x + 2, y + s - 3, s - 4, 1); g.fillRect(x + 2, y + 3, 1, s - 6); g.fillRect(x + s - 3, y + 3, 1, s - 6);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < s; i += 2) {   // ragged edges: 1–2 px bites along all four sides
    const a = 1 + Math.floor(h(x + i, y) * 2.2), b = 1 + Math.floor(h(x + i, y + s) * 2.2), c = 1 + Math.floor(h(x, y + i) * 2.2), d = 1 + Math.floor(h(x + s, y + i) * 2.2);
    g.fillRect(x + i, y, 2, a); g.fillRect(x + i, y + s - b, 2, b); g.fillRect(x, y + i, c, 2); g.fillRect(x + s - d, y + i, d, 2);
  }
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) {   // rounded corners
    g.fillRect(sx > 0 ? cx : cx - 4, sy > 0 ? cy : cy - 4, 4, 4);
    g.fillRect(sx > 0 ? cx + 4 : cx - 5, sy > 0 ? cy : cy - 2, 1, 2); g.fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy + 4 : cy - 5, 2, 1);
  }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = GRASS_DK;
  for (let i = 3; i < s - 3; i += 5) {   // blades of grass leaning over the rim
    if (h(x + i, y + 7) < 0.55) g.fillRect(x + i, y + 2, 1, 2);
    if (h(x + i, y + 9) < 0.55) g.fillRect(x + i, y + s - 4, 1, 2);
    if (h(x + 3, y + i) < 0.5) g.fillRect(x + 2, y + i, 2, 1);
    if (h(x + 5, y + i) < 0.5) g.fillRect(x + s - 4, y + i, 2, 1);
  }
}
function waterDrop(x, y) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#2a1c12'; ctx.fillRect(x - 3, y - 1, 7, 6); ctx.fillRect(x - 2, y - 3, 5, 9); ctx.fillRect(x - 1, y - 5, 3, 2);
  ctx.fillStyle = '#3a8ae8'; ctx.fillRect(x - 2, y - 1, 5, 5); ctx.fillRect(x - 1, y - 3, 3, 8); ctx.fillRect(x, y - 4, 1, 1);
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x - 1, y - 1, 1, 2);
}
// the Farm Board, built from the game's own wood: a panel cut from the plank fence (object 070) on two of its posts
// (286, one sprite: its two stakes are the legs), two notes pinned on, and a green leaf badge when there are points to spend
function drawFarmBoard(F, bx, by) {
  const X = Math.round(bx), Y = Math.round(by), im = img(D.objects.img);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 1, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (im && im.complete) {
    ctx.imageSmoothingEnabled = false;
    const post = objRec('286', 2); if (post) ctx.drawImage(im, post[0], post[1], post[2], post[3], X - Math.round(post[2] / 2), Y - post[3] + 2, post[2], post[3]);   // its two stakes are the legs
    const pl = objRec('070', 0); if (pl) { ctx.fillStyle = '#2a1408'; ctx.fillRect(X - 14, Y - 30, 28, 18); ctx.drawImage(im, pl[0] + 4, pl[1] + 3, 26, 16, X - 13, Y - 29, 26, 16); }
  }
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(X - 9, Y - 26, 7, 8); ctx.fillRect(X + 2, Y - 25, 7, 6);   // the notes
  ctx.fillStyle = '#7a7468'; for (let i = 0; i < 3; i++) { ctx.fillRect(X - 8, Y - 24 + i * 2, 5, 1); if (i < 2) ctx.fillRect(X + 3, Y - 23 + i * 2, 5, 1); }
  ctx.fillStyle = '#c83a3a'; ctx.fillRect(X - 6, Y - 27, 1, 1); ctx.fillRect(X + 5, Y - 26, 1, 1);   // pins
  if (F.pts) { ctx.fillStyle = '#2a1c12'; ctx.fillRect(X + 7, Y - 34, 7, 7); ctx.fillStyle = '#5ac84a'; ctx.fillRect(X + 8, Y - 28, 5, 5); ctx.fillStyle = '#c8f8a0'; ctx.fillRect(X + 9, Y - 27, 2, 2); }
}

// MY CHEST: the chest up and to the left of the Farm Board, where your food is stored
// (every town has one, and they all open the same chest; so has every town a campfire)
let CAMP_SPOTS = null;
const campSpots = () => CAMP_SPOTS || (CAMP_SPOTS = [{ chest: spotAt(VILLAGE.pantry), fire: spotAt(VILLAGE.campfire) }, ...OUTPOSTS.map(O => O.camp)]);
const nearCamp = (w, k) => { if (!w.overworld || w.interior) return null; const S = campSpots().find(q => Math.hypot(w.player.x - q[k].x, w.player.y - q[k].y) < 26); return S ? S[k] : null; };
function drawPantryChest({ x, y }) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.imageSmoothingEnabled = false; drawObjSprite(3, 0, x, y + 5);   // the game's own chest (object 003)
}

// ---------------------------------------------------------------- relics
const RELIC_TYPES = {
  atk:  { name: 'Ember Heart',   icon: 15, per: 0.55, fmt: v => `+${v} Attack` },
  def:  { name: 'Titan Shell',   icon: 16, per: 0.45, fmt: v => `+${v} Defence` },
  hp:   { name: 'Life Bloom',    icon: 17, per: 6,    fmt: v => `+${v} HP` },
  mp:   { name: 'Mana Prism',    icon: 18, per: 4,    fmt: v => `+${v} MP` },
  spd:  { name: 'Swift Feather', icon: 19, per: 0.45, fmt: v => `+${v} Speed` },
  crit: { name: "Hunter's Eye",  icon: 20, per: 0.3,  fmt: v => `+${v}% Crit` },
};
const SIG_RELIC = { brutal: 'atk', last: 'atk', frenzy: 'atk', hide: 'def', thorns: 'def', barrier: 'def', unstop: 'def',
  regen: 'hp', vamp: 'hp', burst: 'hp', mana: 'mp', frost: 'mp', venom: 'crit', crit: 'crit', evade: 'spd', swift: 'spd' };
const RELIC_MINI_CHANCE = 0.12, PEDESTALS = 6;
function makeRelic(sp, tier, src) {
  const S = SPECIES[sp] || {}, type = SIG_RELIC[S.sig] || pick(Object.keys(RELIC_TYPES)), R = RELIC_TYPES[type];
  const mul = src === 'guardian' ? 2.2 : src === 'hole' ? 1.6 : 1;
  const val = Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10);
  return { uid: uid(), type, tier, val, src, name: `${(S.name || 'Ancient').split(' ').pop()}'s ${R.name}`, icon: homeIcon(R.icon) };
}
// bonus from the relics standing on the pedestals (profileStats adds these)
function relicStats(pr) {
  const out = {};
  for (const id of pr.pedestals || []) { const r = id && (pr.relics || []).find(x => x.uid === id); if (r) out[r.type] = Math.round(((out[r.type] || 0) + r.val) * 10) / 10; }
  return out;
}
function relicLine(r) { return `${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`; }

// ---------------------------------------------------------------- storage
const sellCard = c => Math.round(6 * Math.pow(c.tier + 1, 2) * (c.fusion ? 2 : 1));
const sellGear = g => Math.round(8 * Math.pow(g.tier + 1, 2) + gearScore(g) * 0.5);

// ================================================================ the home (an interior you can restyle)
// The house is built here (not a decoded interior): a cosy room with plank walls and windows, a rug, bookshelves, a
// bed, a table and chairs, plants and shields on the wall; the storage chest, the hearth (kitchen) and the wardrobe;
// and an arched door at the back into the RELIC HALL, a stone hall of its own where the six pedestals stand in a
// ring around a rune circle. The wardrobe's "layout" picks one of the house styles below (floor, walls, rug).
const HOME_STYLES = [
  { name: 'Oak Cottage',  floor: 24, wall: 37, rug: 21 },
  { name: 'Straw Lodge',  floor: 44, wall: 36, rug: 12 },
  { name: 'Stone Manor',  floor: 33, wall: 18, rug: 21 },
  { name: 'Tatami House', floor: 57, wall: 38, rug: 2 },
];
function buildHomeMap(S) {
  const W = 20, H = 15, M = blankMap(W, H, 100, S.floor);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wallTop = y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 9 || x === 10));
    if (wallTop) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, (y === 1 || y === 2) && (x === 4 || x === 15) ? 26 : S.wall, 1);   // the back wall, two windows
    else setTile(M, x, y, S.floor);
  }
  for (let y = 8; y <= 11; y++) for (let x = 7; x <= 12; x++) setTile(M, x, y, S.rug);   // the rug
  for (let y = 12; y <= 14; y++) for (const x of [9, 10]) setTile(M, x, y, S.rug);       // a runner to the door
  for (const x of [9, 10]) for (const y of [3, 4]) setSolid(M, x, y, 1);   // the stairwell down to the Relic Hall (drawn by homelife.js drawHallStairs)
  const put = (fi, tx, ty, w = 1, h = 1, dy = 0) => { placeObj(M, 100, fi, tx * WG_T + 8 * w, (ty + 1) * WG_T + dy); for (let y = ty - h + 1; y <= ty; y++) for (let x = tx; x < tx + w; x++) setSolid(M, x, y, 1); };
  put(46, 2, 3); put(48, 4, 3); put(47, 6, 3); put(49, 13, 3);   // bookshelves along the back wall
  put(51, 16, 4, 2, 2);                                         // the bed
  put(50, 18, 4);                                               // a little drawer by it
  put(53, 9, 9, 2, 1, -4);                                      // the table on the rug, chairs either side
  put(59, 7, 9); put(59, 12, 9);
  put(45, 1, 13); put(45, 18, 13); put(45, 1, 3);              // plants
  for (const [fi, tx] of [[8, 12], [9, 13], [0, 7]]) placeObj(M, 100, fi, tx * WG_T + 8, 2 * WG_T + 10);   // shields on the wall
  M.entry = [10 * WG_T, 13 * WG_T + 10];
  M.feats = [{ kind: 'chest', tx: 2, ty: 12 }, { kind: 'stove', tx: 3, ty: 7 }, { kind: 'wardrobe', tx: 16, ty: 9 }, { kind: 'hall', tx: 9, ty: 3, x2: true, flat: true }, { kind: 'bed', tx: 16.5, ty: 5, flat: true }, { kind: 'catalog', tx: 13, ty: 5 }, { kind: 'roomdoor', room: 'trophy', tx: 7.5, ty: 3, flat: true }, { kind: 'roomdoor', room: 'workshop', tx: 12, ty: 3, flat: true }, { kind: 'roomdoor', room: 'cellar', tx: 15, ty: 3, flat: true }];
  for (const f of M.feats) if (f.kind !== 'hall' && !f.flat) setSolid(M, f.tx, f.ty, 1);
  floodReach(M, 10, 12);
  return M;
}
function buildHallMap() {
  const W = 18, H = 14, M = blankMap(W, H, 100, 33);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 8 || x === 9))) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, 18, 1);
    else setTile(M, x, y, x === 1 || x === W - 2 || y === 3 || y === H - 2 ? 34 : 32);   // pale paving, a darker edge along the walls
  }
  for (let y = 9; y <= 13; y++) for (const x of [8, 9]) setTile(M, x, y, 21);   // a red runner from the stairs to the circle
  M.entry = [9 * WG_T, 12 * WG_T + 10];
  // 2026-11-20: the hall is Gemini's painted room (assets/relic_hall_bg.jpg, 18 x 14 tiles, drawn flat under everything as 'hallbg').
  // Its walls, pillars and braziers are made solid where they are painted; the pedestals stand on its six round floor spots
  // and the ritual circle lies on its painted rune circle. (The tile floor below is never seen.)
  M.feats = [{ kind: 'hallbg', tx: -0.5, ty: -0.75, flat: true }, { kind: 'sigil', tx: 8.5, ty: 6.6, flat: true }];
  // over it, the game's own art (the user: the painted "fire is static" and the "flags looks fake same with pillars"; they were painted out
  // by tools/clean_relic_hall.py): waving banners (home art 038, 10 frames), stone pillars (034:1), urns with flickering fire, candle flames
  const at = (x, y) => ({ tx: (x - 8) / 16, ty: (y - 12) / 16 });
  for (const x of [51, 120, 168, 238]) M.feats.push({ kind: 'art', key: '038', seq: [5, 6, 7, 6], ms: 450, flat: true, ...at(x, 62) });   // a gentle sway (all 10 frames at 140 ms moved too much)
  for (const [x, y] of [[28.5, 97], [28.5, 175], [259.5, 97], [259.5, 175]]) M.feats.push({ kind: 'art', key: '034:1', ...at(x, y) });
  for (const x of [114.5, 173.8]) M.feats.push({ kind: 'hallfire', ...at(x, 187) });
  for (const x of [84.4, 203]) M.feats.push({ kind: 'hallcandle', flat: true, ...at(x, 45) });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y <= 3 || x <= 1 || x >= W - 2 || (y >= H - 2 && !(x === 8 || x === 9))) setSolid(M, x, y, 1);
  for (const x of [2, 15]) for (const y of [4, 5, 6, 8, 9, 10, 11]) setSolid(M, x, y, 1);   // the four pillars
  for (const x of [7, 10]) setSolid(M, x, 11, 1); setSolid(M, 15, 7, 1);   // (a pocket the right-hand pedestal shuts off)                                             // the two braziers
  // the six floor spots (in game pixels), going round from the top right like before
  [[205, 86], [224, 120], [205, 154], [83, 154], [65, 120], [83, 86]].forEach(([x, y], i) => {
    M.feats.push({ kind: 'pedestal', i, tx: (x - 8) / 16, ty: (y + 4 - 12) / 16 }); setSolid(M, Math.floor(x / 16), Math.floor(y / 16), 1);
  });
  floodReach(M, 9, 11);
  return M;
}
HOME_STYLES.forEach((S, i) => { WG_MAPS['home_s' + i] = buildHomeMap(S); });
WG_MAPS.relic_hall = buildHallMap();
const HOME_LAYOUTS = HOME_STYLES.map((S, i) => 'home_s' + i);
const HOME_TINTS = [
  { name: 'Natural', col: null }, { name: 'Rose', col: '#ffb8c8' }, { name: 'Mint', col: '#b8ffd8' },
  { name: 'Sky', col: '#b8d8ff' }, { name: 'Lavender', col: '#d8c0ff' }, { name: 'Ember', col: '#ffc890' },
];
const homeOf = pr => { pr.home = pr.home || { layout: 0, tint: 0 }; return pr.home; };
function enterHome(game, door = null) {
  const pr = game.profile, H = homeOf(pr), outside = game.world, p = outside.player; if (H.layout >= HOME_LAYOUTS.length) H.layout = 0; const key = HOME_LAYOUTS[H.layout];
  const w = mapWorld(key), M = MAPS[key];
  w.interior = true; w.peaceful = true; w.home = true; w.name = `${(pr.look && pr.look.name) || 'Hero'}'s Home`;
  const tint = HOME_TINTS[H.tint || 0].col; if (tint) w.bg = tintCanvas(w.bg, tint);
  // move the hero (and familiars) in
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  w.door = door && door.town != null ? { x: door.x, y: door.y, place: door.place } : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY, place: 'Hearthvale' };
  placeHomeFeatures(w, M); placeDecor(w); homeCompany(game, w, party);   // (homelife.js)
  game.outside = outside; game.world = w;
  game.toast('Home: the book by the wall sells furniture and rooms, and the bed is yours to sleep in', '#ffe9a8');
  // (2026-11-29: today's attendance board, still to come outside, gets its labels ready in idle time: daily.js loginWarmSoon)
  if (typeof loginWarmSoon === 'function') loginWarmSoon(game);
}
// The Relic Hall: its own room, through the arched door at the back of the house (and back down its stairs)
function enterHall(game) {
  const home = game.world, p = home.player, M = MAPS.relic_hall, w = mapWorld('relic_hall');
  w.interior = true; w.peaceful = true; w.home = true; w.hall = true; w.name = 'Relic Hall';
  const party = home.actors.filter(a => a === p || (a.ally && a.owner === p));
  home.actors = home.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  placeHomeFeatures(w, M);
  game.hallFrom = home; game.world = w;
  game.toast('Relic Hall — set a relic on each pedestal for its permanent bonus', '#ffe9a8');
}
function leaveHall(game) {
  const w = game.world, home = game.hallFrom, p = w.player; if (!home) return;
  const door = (home.homeFeats || []).find(f => w.doorRoom ? f.kind === 'roomdoor' && f.room === w.doorRoom : f.kind === 'hall');
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) { a.x = (door ? door.x : home.entry.x) + (a === p ? 0 : rand(-14, 14)); a.y = (door ? door.y + (door.kind === 'hall' ? 32 : 20) : home.entry.y - 20) + (a === p ? 0 : 8); a.dir = 2; a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); home.actors.push(a); }
  home.player = p; game.world = home; game.hallFrom = null;
}
// Lay the home's own furniture onto open floor: the storage chest, the stove, the wardrobe (restyle the house) and
// a row of six relic pedestals. Each is a solid little object you walk up to and press Enter.
function placeHomeFeatures(w, M) {
  if (M.feats) {
    w.homeFeats = M.feats.filter(f => homeFeatShown(GAME.profile, f)).map(f => {
      const o = { ...f, x: f.tx * T + (f.x2 ? 16 : 8), y: f.ty * T + 12, draw: drawHomeFeature };
      o.bottom = o.y; o.ground = !!f.flat; o.box = null;   // the sigil lies flat under everyone   // the tiles under them are solid already; the sigil lies flat
      w.objects.push(o);
      return o;
    });
    return;
  }
  const open = (tx, ty) => tx >= 0 && ty >= 0 && tx < M.w && ty < M.h && M.reach[ty * M.w + tx];
  const roomy = (tx, ty) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(tx + dx, ty + dy)) return false; return true; };
  const [ex, ey] = M.entry, etx = Math.floor(ex / T), ety = Math.floor(ey / T);
  const taken = [];
  const free = (tx, ty, gap = 2) => roomy(tx, ty) && Math.hypot(tx - etx, ty - ety) > 4 && taken.every(([a, b]) => Math.abs(a - tx) >= gap || Math.abs(b - ty) >= gap);
  // pedestal row: the open row with the longest run of roomy tiles, upper half first
  let best = null;
  for (let ty = 2; ty < M.h - 2; ty++) {
    let run = [];
    for (let tx = 1; tx < M.w - 1; tx++) {
      if (free(tx, ty, 1)) { run.push(tx); if (run.length >= 11 && (!best || ty < best.ty || run.length > best.run.length + 4)) best = { ty, run: run.slice() }; }
      else run = [];
    }
    if (best && best.run.length >= 11) break;
  }
  const feats = [];
  if (best) { const s = best.run[0] + Math.floor((best.run.length - 11) / 2); for (let i = 0; i < PEDESTALS; i++) { const tx = s + i * 2; feats.push({ kind: 'pedestal', i, tx, ty: best.ty }); taken.push([tx, best.ty]); } }
  const spot = () => { for (let ty = 2; ty < M.h - 2; ty++) for (let tx = 1; tx < M.w - 1; tx++) if (free(tx, ty)) { taken.push([tx, ty]); return [tx, ty]; } return null; };
  for (const kind of ['chest', 'stove', 'wardrobe']) { const s = spot(); if (s) feats.push({ kind, tx: s[0], ty: s[1] }); }
  if (!best) for (let i = 0; i < PEDESTALS; i++) { const s = spot(); if (s) feats.push({ kind: 'pedestal', i, tx: s[0], ty: s[1] }); }
  w.homeFeats = feats.map(f => {
    const o = { ...f, x: f.tx * T + 8, y: f.ty * T + 12, draw: drawHomeFeature };
    o.bottom = o.y; o.box = { x: o.x - 6, y: o.y - 5, w: 12, h: 6 };
    w.objects.push(o);
    return o;
  });
}
const FEAT_LABEL = { chest: 'Storage', stove: 'Kitchen', wardrobe: 'Wardrobe · restyle', pedestal: 'Relic Pedestal', hall: 'Relic Hall' };
// one interior object's sprite, bottom-centre at (x, y)
function drawObjSprite(bank, fi, x, y) { const r = objRec(pad3(bank), fi); if (!r) return; const im = img(D.objects.img); ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] / 2), Math.round(y - r[3]), r[2], r[3]); }
// The game's own loose fire (object bank 216, frames 15-18), flickering, bottom-centre at (x, y) at scale k, with a soft warm glow
function hallFlame(x, y, k, now, seed = 0) {
  const r = objRec('216', 15 + Math.floor((now + seed * 137) / 95) % 4), im = img(D.objects.img); if (!r || !im || !im.complete) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const f = 0.8 + 0.2 * Math.sin(now / 130 + seed), g = ctx.createRadialGradient(x, y - 5 * k, 0, x, y - 5 * k, 16 * k + 6); g.addColorStop(0, `rgba(255,160,60,${0.32 * f})`); g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 16 * k - 6, y - 21 * k - 6, 32 * k + 12, 32 * k + 12); ctx.restore();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] * k / 2), Math.round(y - r[3] * k), r[2] * k, r[3] * k);
}
function drawHomeFeature(o, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return;
  if (drawHomeRoomFeat(o, pr, now)) return;   // (homelife.js)
  if (o.kind === 'hallcandle') { hallFlame(o.x, o.y, 0.6, now, o.tx); return; }   // a candle flame in a wall alcove of the Relic Hall
  if (o.kind === 'hallbg') { const im = img('assets/relic_hall_bg.jpg'); if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, 0, 0, 288, 225); ctx.imageSmoothingEnabled = false; } return; }   // the Relic Hall's painted room
  const x = o.x, y = o.y, im = img(D.icons.home.img);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (o.kind === 'sigil') {   // the rune circle in the middle of the Relic Hall, brighter for every relic set
    const n = (pr.pedestals || []).filter(Boolean).length, k = 0.35 + n / PEDESTALS * 0.65, reso = drawResoLines(o, pr, now), glow = cssRgba(reso || '#ffd678').slice(0, 3).join(',');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, `rgba(${glow},${0.35 * k})`); g.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${glow},${0.7 * k})`; ctx.lineWidth = 1.2;
    for (const r of [44, 36]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.rotate(now / 6000); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36) : ctx.moveTo(36, 0); } ctx.stroke();
    ctx.rotate(-now / 3000); ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30) : ctx.moveTo(30, 0); } ctx.stroke();
    ctx.restore(); { const P = GAME.world && GAME.world.player; if (P && nearRite(GAME.world, P)) text('Enter: The Ritual', x, y + 40, '#ffe9a8', 7); } return;
  }
  if (o.kind === 'hallfire') {   // the game's dark stone urn (home art 020:0) with the game's own flickering fire in it
    drawHomeArt('020:0', x, y + 4); hallFlame(x, y - 9, 1.5, now, o.tx); return;
  }
  if (o.kind === 'hall') {   // an arched doorway in the back wall, lit from within
    ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.moveTo(x - 11, y + 2); ctx.lineTo(x - 11, y - 18); ctx.arc(x, y - 18, 11, Math.PI, 0); ctx.lineTo(x + 11, y + 2); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, y - 28, 0, y); g.addColorStop(0, 'rgba(255,200,110,0.55)'); g.addColorStop(1, 'rgba(255,200,110,0.05)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, y + 2); ctx.lineTo(x - 12, y - 18); ctx.arc(x, y - 18, 12, Math.PI, 0); ctx.lineTo(x + 12, y + 2); ctx.stroke();
    ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(x, y - 31, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === 'pedestal') {   // the game's carved stone orb pedestal (home art 114:3). Empty, its orb sleeps grey; with a relic set
    // the orb lights up and the relic floats above it in a soft glow
    const r = (pr.pedestals || [])[o.i] && (pr.relics || []).find(z => z.uid === pr.pedestals[o.i]);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 40, 19, 46); ctx.clip(); if (!r) ctx.filter = 'saturate(0.4) brightness(0.85)'; drawHomeArt('114:3', x, y + 4); ctx.restore();   // (clipped: the art's hard black drop shadow is left off)
    if (r) {
      const bob = Math.sin(now / 500 + o.i) * 1.5, oy = y - 22;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, oy, 1, x, oy, 16); g.addColorStop(0, `rgba(170,220,255,${0.35 + 0.1 * Math.sin(now / 700 + o.i)})`); g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 16, oy - 16, 32, 32); ctx.restore();
      iconCentered('items', r.icon, x, y - 44 + bob, 13);
      text(RELIC_TYPES[r.type].fmt(r.val), x, y - 58 + bob, '#ffe9a8', 7);
    }
  } else {
    const ic = { chest: 27, stove: 12, wardrobe: 16 }[o.kind];   // chest: the big wooden chest
    if (o.kind === 'stove') {   // the hearth: the stone oven, a fire flickering inside
      drawObjSprite(100, 56, x, y + 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.6 + 0.4 * Math.sin(now / 90) * Math.sin(now / 37);
      const g = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 12); g.addColorStop(0, `rgba(255,150,50,${0.55 * f})`); g.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (o.kind === 'wardrobe') drawObjSprite(100, 52, x, y + 2);
    else if (im && im.complete) { ctx.imageSmoothingEnabled = false; { const z = o.kind === 'chest' ? 24 : 18; ctx.drawImage(im, ic * 32, 0, 32, 32, x - z / 2, y - (o.kind === 'stove' ? 22 : z - 2), z, z); } }
  }
  const p = GAME.world && GAME.world.player;
  if (p && Math.hypot(p.x - x, p.y - (o.kind === 'hall' ? y + 12 : y)) < 24 && FEAT_LABEL[o.kind]) text(`Enter: ${FEAT_LABEL[o.kind]}${o.kind === 'pedestal' ? ' ' + (o.i + 1) : ''}`, x, y - (o.kind === 'pedestal' ? 70 : 32), '#ffffff', 7);
}
// Enter in the village or at home
function homeInteract(game, w) {
  if (w.home) {
    const p = w.player; let f = null, bd = 24;
    for (const o of w.homeFeats || []) { if (o.kind === 'sigil') continue; const d = Math.hypot(p.x - o.x, p.y - (o.kind === 'hall' || o.kind === 'roomdoor' ? o.y + 12 : o.y)); if (d < bd && o.kind !== 'art') { bd = d; f = o; } }
    if (!f) { if (w.hall && nearRite(w, p)) { game.openMenu(riteMenu()); return true; } return false; }
    if (f.kind === 'hall') enterHall(game);
    else if (f.kind === 'chest') game.openMenu(storageMenu());
    else if (f.kind === 'stove') game.openMenu(kitchenMenu());
    else if (f.kind === 'wardrobe') game.openMenu(wardrobeMenu());
    else if (homeFeatAct(game, f)) return true;
    else game.openMenu(pedestalMenu(f.i));
    return true;
  }
  if (typeof nearWaystone === 'function' && nearWaystone(w)) { game.openMenu(travelMenu()); return true; }   // TRAVEL to a safe point
  if (nearSpot(w, VILLAGE.board)) { game.openMenu(farmMenu(null)); return true; }
  if (nearTownBoard(w)) { game.openMenu(farmMenu(nearTownBoard(w).i)); return true; }
  if (nearCamp(w, 'chest')) { game.openMenu(pantryMenu()); return true; }
  if (nearCamp(w, 'fire')) { game.openMenu(campfireMenu()); return true; }
  if (nearSpot(w, VILLAGE.well) || nearTownWell(w)) {   // a well fills the watering can, like the lake shore
    const F = farmer(game.profile); F.water = canCap(game.profile); game.save();
    game.toast(`Filled the watering can at the well · ${F.water}/${F.water}`, '#9fd8ff'); return true;
  }
  // a butcher's door (any town's): led animals are traded in at once; with none, the butcher's counter opens (butcher.js)
  if (nearButcher(w)) { if (animalLeads(w).length || typeof butcherMenu !== 'function') butcherUse(game, w); else game.openMenu(butcherMenu(w.butcher.town)); return true; }
  if (barnKeep(game, w) || yardTend(game, w)) return true;
  const i = nearPlot(w);
  if (i >= 0) { plotInteract(game, i); return true; }
  if (nearLake(w) && !nearTalker(w)) { lakeInteract(game); return true; }   // (someone to talk to right here, like the Lake Angler, comes first: townInteract)
  return false;
}
// teleport home (inventory button): straight back to the village and in through your front door
function teleportHome(game) {
  if (!game.profile || leadingBlocks(game)) return;
  game.closeMenu(); game.goTown('home'); enterHome(game, typeof homePointDoor === 'function' ? homePointDoor(game.profile) : null);   // (the home point: towns.js)
  const p = game.world.player; game.world.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#9fe8ff' }, { x: p.x, y: p.y, r: 18, t: -120, col: '#ffffff' });
  game.toast('Teleported home', '#9fe8ff');
}

// ================================================================ menus (one shared panel look)
// rows: { icon (item icon id) | card | gear, name, sub, right, col, dim }
const PM = { x: 110, y: 40, w: 420, h: 290, rowH: 24, rows: 8 };
// row art for a panel that has no item icon: a building from the map art, or a character's own sprite, fitted to the row
const objRow = (bank, fi) => (x, y) => { const r = objRec(bank, fi), im = img(D.objects.img); if (!r || !im) return; const s = Math.min(1, 20 / r[2], 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const npcRow = id => (x, y) => { const B = D.npcs[id], e = B && B.anims.idle[2][0], r = e && B.frames[e[0]], im = B && img(B.imgs[0]); if (!r || !im) return; const s = Math.min(1, 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const HOUSE_ROW = objRow('013', 12);
function panelMenu(m, spec, now) {
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PM.x, PM.y, PM.w, PM.h, spec.frame);
  goldText(spec.title, VW / 2, PM.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  if (spec.gold != null) { const gs = `${spec.gold} G`; text(gs, PM.x + PM.w - 16, PM.y + 16, '#ffd23f', 8, 'right'); iconCentered('items', homeIcon(21), PM.x + PM.w - 22 - textW(gs, 8), PM.y + 16, 11); }
  if (spec.tabs) spec.tabs.forEach((t, i) => {
    const tw = 70, tx = PM.x + 16 + i * (tw + 6), ty = PM.y + 30, on = i === m.tab;
    ctx.fillStyle = on ? 'rgba(255,215,120,0.25)' : 'rgba(0,0,0,0.35)'; rrect(ctx, tx, ty, tw, 15, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, tx + 0.4, ty + 0.4, tw - 0.8, 14.2, 4); ctx.stroke();
    text(t, tx + tw / 2, ty + 7.8, on ? '#ffe9a8' : '#c9c1a8', 7.5);
  });
  const rows = spec.rows, y0 = PM.y + (spec.tabs ? 52 : 34), top = m.scroll || 0;
  if (!rows.length) text(spec.empty || 'Nothing here.', VW / 2, y0 + 60, '#9a917c', 8.5);
  for (let k = 0; k < PM.rows; k++) {
    const i = top + k, r = rows[i]; if (!r) break;
    const y = y0 + k * PM.rowH, sel = i === m.cur;
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.18)' : k % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.22)'; rrect(ctx, PM.x + 14, y, PM.w - 28, PM.rowH - 3, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, PM.x + 14.5, y + 0.5, PM.w - 29, PM.rowH - 4, 4); ctx.stroke(); }
    const ix = PM.x + 28, iy = y + (PM.rowH - 3) / 2;
    ctx.save(); if (r.dim) ctx.globalAlpha = 0.45;
    if (r.card) monsterPreview(r.card.sp, ix - 9, iy - 9, 18, 18, r.card.tier, now);
    else if (r.draw) r.draw(ix, iy);
    else if (r.icon != null) iconCentered('items', r.icon, ix, iy, 17);
    text(r.name, PM.x + 44, iy - (r.sub ? 4 : 0), r.col || '#f4ecd8', 8, 'left');
    if (r.sub) text(r.sub, PM.x + 44, iy + 6, '#bcae94', 6, 'left');
    if (r.right) text(r.right, PM.x + PM.w - 22, iy, r.rightCol || '#ffd23f', 8, 'right');
    ctx.restore();
  }
  if (rows.length > PM.rows) text(`${top + 1}–${Math.min(rows.length, top + PM.rows)} of ${rows.length}`, PM.x + PM.w - 18, PM.y + PM.h - 30, '#9a917c', 6, 'right');
  (spec.buttons || []).forEach(b => {
    const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(b.y, b.h); ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 5); ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, b.col || '#ffe9a8', 7.5);
  });
  if (spec.info) text(spec.info, VW / 2, PM.y + PM.h - 18, '#e8e2cf', 7);
  text(spec.keys || '↑↓ choose · Enter select · Esc close', VW / 2, PM.y + PM.h + 10, '#9a917c', 7);
}
// common list navigation (keys + mouse wheel-free scrolling + clicks). Returns { ok, clickedRow }
function panelNav(m, n, tabs) {
  const k = navInput();
  if (tabs) { if (k.l || hit('KeyQ')) { m.tab = (m.tab + tabs - 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; } if (k.r || hit('KeyE')) { m.tab = (m.tab + 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; }
    for (let i = 0; i < tabs; i++) if (clicked(PM.x + 16 + i * 76, PM.y + 30, 70, 15)) { m.tab = i; m.cur = 0; m.scroll = 0; m.confirm = null; } }
  if (k.u) { m.cur = Math.max(0, m.cur - 1); m.confirm = null; }
  if (k.d) { m.cur = Math.min(Math.max(0, n - 1), m.cur + 1); m.confirm = null; }
  m.cur = clamp(m.cur, 0, Math.max(0, n - 1));
  m.scroll = clamp(m.scroll || 0, Math.max(0, m.cur - PM.rows + 1), m.cur);
  const y0 = PM.y + (tabs ? 52 : 34);
  let row = -1;
  for (let k2 = 0; k2 < PM.rows; k2++) if (clicked(PM.x + 14, y0 + k2 * PM.rowH, PM.w - 28, PM.rowH - 3)) row = m.scroll + k2;
  let ok = k.ok;
  if (row >= 0 && row < n) { if (row === m.cur) ok = true; m.cur = row; }
  return { ok, back: k.back };
}
const btnHit = b => clicked(b.x, b.y, b.w, b.h);

// ---------------------------------------------------------------- storage chest
function storageMenu() { return { type: 'storage', tab: 0, cur: 0, scroll: 0, confirm: null }; }
const STORE_TABS = ['CARDS', 'GEAR'];
// J5: q filters by name (cardsearch.js findMatch: any part of the name, any case)
function storageRows(pr, tab, q) {
  const S = pr.storage || { cards: [], gear: [] };
  if (q && typeof findMatch === 'function') return storageRows(pr, tab).filter(r => findMatch(r.name, q));
  if (tab === 0) return S.cards.slice().sort((a, b) => b.tier - a.tier).map(c => ({ ref: c, card: c, name: `${cardName(c)}`, sub: `${rankLabel(c)} card${c.fusion ? ' · fusion' : ''}`, right: `${sellCard(c)} G`, col: rankColor(c.tier) }));
  return S.gear.slice().sort((a, b) => b.tier - a.tier || gearScore(b) - gearScore(a)).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `${SLOT_LABEL[g.slot]} · ${gearLines(g).slice(0, 2).join(' · ')}${isUpgrade(pr, g) ? ' · ▲ upgrade' : ''}`, right: `${sellGear(g)} G`, col: rankColor(g.tier) }));
}
const SB = { take: { x: PM.x + 18, y: PM.y + PM.h - 50, w: 110, h: 18, label: 'TAKE / EQUIP (Enter)' }, sell: { x: PM.x + 136, y: PM.y + PM.h - 50, w: 90, h: 18, label: 'SELL (X)' }, all: { x: PM.x + PM.w - 128, y: PM.y + PM.h - 50, w: 110, h: 18, label: 'SELL ALL', col: '#ff9a7a' } };
function updateStorage(game, m) {
  const pr = game.profile; pr.storage = pr.storage || { cards: [], gear: [] };
  // J5: the FIND bar (cardsearch.js): a click or / starts it; while typing, the letters go to it, not to the keys below
  if (typeof findTyping === 'function') {
    if (findBarClick(m, m.findRect)) return;
    if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
    if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }
    findTyping(m);
  }
  // (2026-11-30: Storage holds 3,000 cards now) Page Up / Page Down move a whole page, Home / End to the first and last row
  { const n0 = storageRows(pr, m.tab, m.findQ).length;
    if (hit('PageDown')) m.cur = Math.min(Math.max(0, n0 - 1), (m.cur || 0) + PM.rows); if (hit('PageUp')) m.cur = Math.max(0, (m.cur || 0) - PM.rows);
    if (hit('Home')) m.cur = 0; if (hit('End')) m.cur = Math.max(0, n0 - 1); }
  const rows = storageRows(pr, m.tab, m.findQ), nav = panelNav(m, rows.length, 2), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const list = m.tab === 0 ? pr.storage.cards : pr.storage.gear;
  const remove = it => { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); };
  if ((nav.ok || btnHit(SB.take)) && r) {
    if (m.tab === 0) {
      if (pr.deck.length >= deckMax(pr)) { game.toast(`Deck is full (${deckMax(pr)}) — free a slot first`, '#ff8a8a'); return; }
      remove(r.ref); pr.cards.push(r.ref); pr.deck.push(r.ref.uid); game.toast(`${cardName(r.ref)} added to your deck`, '#8fffd0');
    } else {
      const g = r.ref;
      if (g.slot === 'weapon' && g.cls !== pr.cls) { game.toast('That weapon is for another class', '#ff8a8a'); return; }
      remove(g); pr.gear.push(g); pr.eq[g.slot] = g.uid; game.toast(`Equipped ${g.name}`, '#8fffd0');
    }
    game.save(); game.refreshPlayer();
  }
  const locked = it => ((m.tab === 0 ? pr.deckLock : pr.gearLock) || []).includes(it.uid);   // (locks: invextras.js; locked items are never sold)
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r && locked(r.ref)) { game.toast(`${r.name} is locked: take it out and press L in your inventory to unlock it`, '#ffd27a'); return; }
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r) {
    const v = m.tab === 0 ? sellCard(r.ref) : sellGear(r.ref);
    const sell = () => { if (!list.includes(r.ref)) return; remove(r.ref); pr.gold = (pr.gold || 0) + v; game.toast(`Sold ${r.name} for ${v} G`, '#ffd23f'); game.save(); };
    // J3: a stored card of rank A and up asks once, in a clear panel (confirmask.js); everything else sells at once, as before
    if (m.tab === 0 && typeof zAskRare === 'function' && zAskRare(r.ref)) zAsk({ title: 'SELL THIS CARD?', name: `${r.name} (rank ${RANKS[r.ref.tier]})`, lines: [`It is sold for ${v} G and leaves your Storage.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: sell });
    else sell();
  }
  if (btnHit(SB.all)) {
    if (!rows.length) return;
    const sold = rows.filter(x => !locked(x.ref)), v = sold.reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
    // (J5: with a search on, SELL ALL sells only the rows shown, so exactly those leave)
    const go = () => {
      const out = new Set(sold.map(x => x.ref));
      if (m.tab === 0) pr.storage.cards = pr.storage.cards.filter(c => !out.has(c)); else pr.storage.gear = pr.storage.gear.filter(g => !out.has(g));
      pr.gold = (pr.gold || 0) + v; m.confirm = null; m.cur = 0;
      game.toast(`Sold ${sold.length} ${STORE_TABS[m.tab].toLowerCase()} for ${v} G${sold.length < rows.length ? ` (${rows.length - sold.length} locked kept)` : ''}`, '#ffd23f'); game.save();
    };
    // J3: when cards of rank A and up are among them, one clear panel names them (confirmask.js) instead of the second click
    const rare = m.tab === 0 && typeof zAskRare === 'function' ? sold.filter(x => zAskRare(x.ref)) : [];
    if (rare.length) {
      const names = rare.slice(0, 2).map(x => `${x.name} (${RANKS[x.ref.tier]})`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
      m.confirm = null; zAsk({ title: 'SELL ALL OF THESE?', name: `${sold.length} card${sold.length > 1 ? 's' : ''} for ${v} G`, lines: [`Rank A and up among them: ${names}.`, 'This cannot be undone.'], yes: 'SELL ALL', no: 'KEEP', onYes: go });
      return;
    }
    if (m.confirm !== 'all') { m.confirm = 'all'; return; }
    go();
  }
}
function drawStorage(game, m, now) {
  const pr = game.profile, rows = storageRows(pr, m.tab, m.findQ), lk = (m.tab === 0 ? pr.deckLock : pr.gearLock) || [], total = rows.filter(x => !lk.includes(x.ref.uid)).reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
  const all = { ...SB.all, label: m.confirm === 'all' ? `CLICK AGAIN: +${total} G` : 'SELL ALL' };
  panelMenu(m, { title: 'STORAGE', gold: pr.gold || 0, tabs: STORE_TABS.map((t, i) => `${t} (${(i ? (pr.storage || {}).gear : (pr.storage || {}).cards || []).length || 0})`), rows,
    empty: m.findQ ? `No names here have "${m.findQ}" in them.` : m.tab === 0 ? `Cards past your bag's ${CARD_BAG_MAX} wait here (up to ${HOME_STORE_CAP}).` : 'Nothing stored here.',
    buttons: [{ ...SB.take, label: m.tab === 0 ? 'ADD TO DECK (Enter)' : 'EQUIP (Enter)' }, SB.sell, all],
    keys: m.findOn ? 'Type a name · Backspace: undo a letter · Enter: done · Esc: clear' : '←→ tab · ↑↓ choose · PgUp/PgDn page · Enter take · X sell one · / find · P auto-sell · Esc close' }, now);
  // J5: the FIND chip, right of the tabs (a bar once a search is on)
  if (typeof findBar === 'function') m.findRect = findBar(m, PM.x + 170, PM.y + 30, PM.w - 186, 15, now, { count: m.findQ || m.findOn ? rows.length : null, chipW: 34 });
}

// ---------------------------------------------------------------- relic pedestals
function pedestalMenu(i) { return { type: 'pedestal', ped: i, cur: 0, scroll: 0 }; }
function pedestalRows(pr, m) {
  const placed = new Set((pr.pedestals || []).filter(Boolean)), cur = (pr.pedestals || [])[m.ped];
  const rows = [];
  if (cur) rows.push({ remove: true, icon: homeIcon(22), name: 'Take the relic down', sub: 'it goes back to your collection', col: '#ff9a7a' });
  for (const r of (pr.relics || []).slice().sort((a, b) => b.val * (b.tier + 1) - a.val * (a.tier + 1)))
    rows.push({ ref: r, icon: r.icon, name: r.name, sub: relicLine(r) + (placed.has(r.uid) ? (r.uid === cur ? ' · on this pedestal' : ' · on another pedestal') : ''), col: rankColor(r.tier), dim: placed.has(r.uid) && r.uid !== cur });
  return rows;
}
function updatePedestal(game, m) {
  const pr = game.profile; pr.pedestals = pr.pedestals || Array(PEDESTALS).fill(null);
  const rows = pedestalRows(pr, m), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (hit('ArrowLeft', 'KeyA')) m.ped = (m.ped + PEDESTALS - 1) % PEDESTALS;
  if (hit('ArrowRight', 'KeyD')) m.ped = (m.ped + 1) % PEDESTALS;
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (r.remove) pr.pedestals[m.ped] = null;
  else { const j = pr.pedestals.indexOf(r.ref.uid); if (j >= 0) pr.pedestals[j] = null; pr.pedestals[m.ped] = r.ref.uid; game.toast(`${r.ref.name} set — ${RELIC_TYPES[r.ref.type].fmt(r.ref.val)} permanently`, '#ffd23f'); }
  game.save(); game.refreshPlayer();
}
function drawPedestal(game, m, now) {
  const pr = game.profile, bonus = relicStats(pr);
  const sum = Object.keys(bonus).map(k => RELIC_TYPES[k].fmt(bonus[k])).join(' · ') || 'no relics placed yet';
  panelMenu(m, { title: `RELIC PEDESTAL ${m.ped + 1} / ${PEDESTALS}`, rows: pedestalRows(pr, m), empty: 'No relics yet — every boss drops one (Guardians and black-hole bosses always).',
    info: `Permanent bonus: ${sum}`, keys: '←→ pedestal · ↑↓ choose · Enter place · Esc close' }, now);
}

// ---------------------------------------------------------------- kitchen
const RECIPES = [
  { out: 'bread', n: 1, need: { wheat: 3 } },
  { out: 'roast', n: 1, need: { meat: 2 } },
  { out: 'stew', n: 1, need: { carrot: 1, tomato: 1, meat: 1 } },
  { out: 'salad', n: 1, need: { carrot: 1, tomato: 1, berry: 1 } },
  { out: 'tart', n: 1, need: { berry: 3, wheat: 1 } },
  { out: 'burger', n: 1, need: { meat: 1, wheat: 2, tomato: 1 } },
  { out: 'pie', n: 1, need: { pumpkin: 1, wheat: 2, berry: 1 } },
  { out: 'leafsalad', n: 1, need: { lettuce: 2, tomato: 1 } },
  { out: 'orchardbowl', n: 1, need: { nectarine: 2, berry: 2 } },
  { out: 'moonbroth', n: 1, need: { moonflower: 1, berry: 2, wheat: 1 } },
  { out: 'dragonfeast', n: 1, need: { dragonfruit: 1, pumpkin: 2, meat: 2 } },
];
function kitchenMenu() { return { type: 'kitchen', cur: 0, scroll: 0 }; }
// ---------------------------------------------------------------- the campfire by the farm
// Put farm food in, get campfire food out: each dish roasts crops into a snack with a stronger, longer buff.
const CAMPFIRE_RECIPES = [
  { out: 'firecarrot', n: 1, need: { carrot: 3 } },
  { out: 'chartomato', n: 1, need: { tomato: 2 } },
  { out: 'toastberry', n: 1, need: { berry: 3 } },
  { out: 'emberpump', n: 1, need: { pumpkin: 1 } },
  { out: 'flatbread', n: 1, need: { wheat: 2 } },
  { out: 'skewer', n: 1, need: { meat: 1, tomato: 1 } },
  { out: 'smokedmeat', n: 1, need: { meat: 3 } },
  { out: 'friedegg', n: 1, need: { egg: 2 } },
  { out: 'eggtoast', n: 1, need: { egg: 1, wheat: 1 } },
  { out: 'warmmilk', n: 1, need: { milk: 1 } },
  { out: 'cheesetoast', n: 1, need: { cheese: 1, wheat: 2 } },
  { out: 'trailstew', n: 1, need: { meat: 1, carrot: 1 } },
  { out: 'pumpsoup', n: 1, need: { pumpkin: 1, milk: 1 } },
  { out: 'compote', n: 1, need: { berry: 2, milk: 1 } },
  { out: 'grillnect', n: 1, need: { nectarine: 2 } },
  { out: 'lettucewrap', n: 1, need: { lettuce: 2, meat: 1 } },
  { out: 'truffletoast', n: 1, need: { truffle: 1, wheat: 1 } },
  { out: 'carrotcake', n: 1, need: { carrot: 2, egg: 1, wheat: 1 } },
  { out: 'moontea', n: 1, need: { moonflower: 1, milk: 1 } },
  { out: 'grilledfish', n: 1, need: { fish: 1 } },
  { out: 'fishskewer', n: 1, need: { fish: 1, tomato: 1 } },
  { out: 'smokedfish', n: 1, need: { fish: 3 } },
  { out: 'fishstew', n: 1, need: { fish: 2, milk: 1 } },
  { out: 'fishpie', n: 1, need: { fish: 1, wheat: 2, egg: 1 } },
  { out: 'prizefillet', n: 1, need: { prizefish: 1 } },
  { out: 'seafeast', n: 1, need: { prizefish: 1, pumpkin: 1, milk: 1 } },
];
function campfireMenu() { return { type: 'campfire', cur: 0, scroll: 0 }; }
function updateCampfire(game, m) {
  const pr = game.profile, nav = panelNav(m, CAMPFIRE_RECIPES.length, 0), R = CAMPFIRE_RECIPES[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !R) return;
  if (!canCook(pr, R)) { game.toast('Not enough food for that', '#ff8a8a'); return; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); game.save();
  game.toast(`Roasted ${ITEMS[R.out].name} over the fire!`, '#ffb060');
  const w = game.world, c = (w && nearCamp(w, 'fire')) || spotAt(VILLAGE.campfire); if (w) for (let k = 0; k < 8; k++) w.particles.push({ x: c.x + rand(-4, 4), y: c.y - 6, vx: rand(-20, 20), vy: rand(-60, -30), t: 0, life: rand(400, 700), col: k % 2 ? '#ffd27a' : '#ff7a2a' });
}
function drawCampfireMenu(game, m, now) {
  const pr = game.profile;
  const rows = CAMPFIRE_RECIPES.map(R => { const F = MEAL_FX[R.out], ok = canCook(pr, R);
    return { icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · ') + (F ? `  →  ${mealText(F)}` : ''),
      right: ok ? 'ROAST' : '—', rightCol: ok ? '#ffb060' : '#9a917c', dim: !ok }; });
  const R = CAMPFIRE_RECIPES[m.cur], F = R && MEAL_FX[R.out];
  panelMenu(m, { title: 'CAMPFIRE', rows, info: R ? `+${ITEMS[R.out].hunger} hunger · SNACK · ${F.name} for ${Math.round(F.dur / 60000)} min` : '', keys: '↑↓ choose · Enter roast · Esc close' }, now);
}
// the campfire itself, built from the game's own pieces so it matches the world: two bound logs (object 012) crossed, the game's
// little flame (object 020 frames 15-18) flickering on them, sparks and smoke rising, a warm glow.
// (Object 020's frames 0-14 are a skull brazier, not a campfire; the hand-painted assets/campfire.png didn't match the game's
// style either. The user called out both, 2026-11-06.)
const CAMPFIRE_ART = { log: '012', logScale: 0.7, logTilt: 0.42, flameBank: '020', flames: [15, 16, 17, 18], flameScale: 1.5, ms: 120 };
function drawCampfire({ x, y }, now) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, 34); gl.addColorStop(0, `rgba(255,170,70,${0.45 + 0.1 * Math.sin(now / 90)})`); gl.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y - 4, 34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y) + 3, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // crossed logs, then the flame on top
  const A = CAMPFIRE_ART, Fr = D.objects.frames, im = img(D.objects.img), L = Fr[D.objects.banks[A.log].f[0]];
  const R = Fr[D.objects.banks[A.flameBank].f[A.flames[Math.floor(now / A.ms) % A.flames.length]]];
  ctx.imageSmoothingEnabled = false;
  if (L && R && im && im.complete && im.naturalWidth) {
    const s = A.logScale;
    for (const a of [A.logTilt, -A.logTilt]) { ctx.save(); ctx.translate(Math.round(x), Math.round(y) - 1); ctx.rotate(a); ctx.drawImage(im, L[0], L[1], L[2], L[3], -L[2] * s / 2, -L[3] * s / 2, L[2] * s, L[3] * s); ctx.restore(); }
    const fs = A.flameScale; ctx.drawImage(im, R[0], R[1], R[2], R[3], Math.round(x - R[2] * fs / 2), Math.round(y - 2 - R[3] * fs), R[2] * fs, R[3] * fs);
  }
  for (let i = 0; i < 6; i++) { const k = (now / 900 + i / 6) % 1; ctx.globalAlpha = 1 - k;   // sparks rising
    ctx.fillStyle = i % 2 ? '#ffd27a' : '#ff8a3a'; ctx.fillRect(Math.round(x + Math.sin(now / 300 + i * 2) * 4 * (1 + k)), Math.round(y - 18 - k * 18), 1, 1); }
  for (let i = 0; i < 3; i++) { const k = (now / 2400 + i / 3) % 1; ctx.globalAlpha = 0.25 * (1 - k);   // a thin smoke
    ctx.fillStyle = '#c8c0b8'; const sz = Math.round(2 + k * 4); ctx.fillRect(Math.round(x + Math.sin(now / 800 + i) * 3 + k * 5), Math.round(y - 22 - k * 22), sz, sz); }
  ctx.globalAlpha = 1;
}
const canCook = (pr, R) => Object.entries(R.need).every(([id, n]) => itemCount(pr, id) >= n);
function updateKitchen(game, m) {
  const pr = game.profile, nav = panelNav(m, RECIPES.length, 0), R = RECIPES[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !R) return;
  if (!canCook(pr, R)) { game.toast('Missing ingredients', '#ff8a8a'); return; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); game.save();
  game.toast(`Cooked ${ITEMS[R.out].name}!${CLASSES[pr.cls].chef ? ' ★★★★★' : ''}`, '#ffd27a');
}
function drawKitchen(game, m, now) {
  const pr = game.profile;
  const rows = RECIPES.map(R => ({ icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · '), right: canCook(pr, R) ? 'COOK' : '—', rightCol: canCook(pr, R) ? '#8fffb0' : '#7a7468', dim: !canCook(pr, R) }));
  const R = RECIPES[m.cur];
  panelMenu(m, { title: 'KITCHEN', rows, info: R ? `+${ITEMS[R.out].hunger} hunger · ${ITEMS[R.out].desc}` : '', keys: '↑↓ choose · Enter cook · Esc close' }, now);
}

// ---------------------------------------------------------------- MY CHEST (the food store by the farm)
// Your bag on the left, My Chest on the right: ←/→ picks a side, ↑/↓ an item, Enter (or a click on the chosen row)
// moves one to the other side, X the whole stack. STORE ALL / TAKE ALL move every bit of food across. Seeds stay in
// the bag. The chest is pr.pantry.
function pantryMenu() { return { type: 'pantry', tab: 0, cur: 0, scroll: 0 }; }
const isFood = id => ITEMS[id] && ITEMS[id].kind !== 'seed';
const pantryCount = pr => Object.values(pr.pantry || {}).reduce((s, n) => s + n, 0);
const bagFoodCount = pr => Object.keys(pr.items || {}).filter(isFood).reduce((s, id) => s + pr.items[id], 0);
function pantryRows(pr, side) {
  const src = side === 0 ? pr.items || {} : pr.pantry || {};
  return Object.keys(ITEMS).filter(id => isFood(id) && src[id] > 0).map(id => ({ id, n: src[id] }));
}
const CH = { x: PM.x + 12, y: PM.y + 34, colW: 192, gap: 12, rowH: 20, rows: 9 };
const chCol = side => CH.x + side * (CH.colW + CH.gap);
const PB = { one: { x: PM.x + 12, y: PM.y + PM.h - 30, w: 92, h: 18, label: 'MOVE 1 (Enter)' }, stack: { x: PM.x + 110, y: PM.y + PM.h - 30, w: 92, h: 18, label: 'MOVE STACK (X)' },
  all: { x: PM.x + 216, y: PM.y + PM.h - 30, w: 92, h: 18, label: 'STORE ALL ⇢', col: '#8fffb0' }, take: { x: PM.x + 314, y: PM.y + PM.h - 30, w: 94, h: 18, label: '⇠ TAKE ALL', col: '#9fd8ff' } };
function pantryMove(pr, id, n, toChest) {
  pr.pantry = pr.pantry || {};
  const from = toChest ? pr.items : pr.pantry, k = Math.min(n, from[id] || 0); if (!k) return 0;
  if (toChest) { addItem(pr, id, -k); pr.pantry[id] = (pr.pantry[id] || 0) + k; }
  else { pr.pantry[id] -= k; if (pr.pantry[id] <= 0) delete pr.pantry[id]; addItem(pr, id, k); }
  return k;
}
function updatePantry(game, m) {
  const pr = game.profile, k = navInput();
  if (k.back) { game.closeMenu(); return; }
  if (k.l || k.r) { m.tab = k.l ? 0 : 1; m.cur = Math.min(m.cur, Math.max(0, pantryRows(pr, m.tab).length - 1)); }
  let rows = pantryRows(pr, m.tab), clickMove = false;
  for (const side of [0, 1]) pantryRows(pr, side).forEach((r, i) => {
    if (i < CH.rows && clicked(chCol(side), CH.y + 14 + i * CH.rowH, CH.colW, CH.rowH - 2)) { clickMove = m.tab === side && m.cur === i; m.tab = side; m.cur = i; }
  });
  rows = pantryRows(pr, m.tab);
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(Math.max(0, rows.length - 1), m.cur + 1);
  m.cur = clamp(m.cur, 0, Math.max(0, rows.length - 1));
  const r = rows[m.cur], toChest = m.tab === 0, stack = hit('KeyX') || btnHit(PB.stack);
  if (r && (k.ok || clickMove || btnHit(PB.one) || stack)) {
    const n = pantryMove(pr, r.id, stack ? Infinity : 1, toChest);
    game.toast(`${n} × ${ITEMS[r.id].name} → ${toChest ? 'My Chest' : 'your bag'}`, '#ffe9a8'); game.save();
    m.cur = Math.min(m.cur, Math.max(0, pantryRows(pr, m.tab).length - 1));
  }
  for (const [B, intoChest] of [[PB.all, true], [PB.take, false]]) if (btnHit(B)) {
    const src = intoChest ? pr.items || {} : pr.pantry || {}; let n = 0;
    for (const id of Object.keys(src).filter(isFood)) n += pantryMove(pr, id, Infinity, intoChest);
    game.toast(n ? `Moved ${n} food ${intoChest ? 'into My Chest' : 'into your bag'}` : intoChest ? 'No food in your bag' : 'My Chest is empty', '#ffe9a8'); if (n) game.save();
  }
}
function drawPantry(game, m, now) {
  const pr = game.profile;
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PM.x, PM.y, PM.w, PM.h);
  goldText('MY CHEST', VW / 2, PM.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  for (const side of [0, 1]) {
    const x = chCol(side), rows = pantryRows(pr, side), on = m.tab === side;
    ctx.fillStyle = on ? 'rgba(255,215,120,0.12)' : 'rgba(0,0,0,0.25)'; rrect(ctx, x, CH.y - 2, CH.colW, CH.rows * CH.rowH + 18, 5); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.8; rrect(ctx, x + 0.5, CH.y - 1.5, CH.colW - 1, CH.rows * CH.rowH + 17, 5); ctx.stroke();
    text(side ? `MY CHEST  (${pantryCount(pr)})` : `BAG  (${bagFoodCount(pr)})`, x + CH.colW / 2, CH.y + 6, on ? '#ffe9a8' : '#c9c1a8', 7.5);
    if (!rows.length) text(side ? 'Empty — store food here' : 'No food in your bag', x + CH.colW / 2, CH.y + 60, '#8a8070', 7);
    rows.slice(0, CH.rows).forEach((r, i) => {
      const y = CH.y + 14 + i * CH.rowH, sel = on && i === m.cur;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.22)' : i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.22)'; rrect(ctx, x + 3, y, CH.colW - 6, CH.rowH - 2, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, x + 3.5, y + 0.5, CH.colW - 7, CH.rowH - 3, 4); ctx.stroke(); }
      iconCentered('items', itemIcon(r.id), x + 14, y + CH.rowH / 2 - 1, 14);
      text(ITEMS[r.id].name, x + 25, y + CH.rowH / 2 - 0.5, '#f4ecd8', 7, 'left');
      text(`×${r.n}`, x + CH.colW - 10, y + CH.rowH / 2 - 0.5, '#ffd23f', 7, 'right');
      if (sel) text(side ? '⇠' : '⇢', side ? x - 6 : x + CH.colW + 6, y + CH.rowH / 2 - 0.5, `rgba(255,233,168,${0.6 + 0.4 * Math.sin(now / 200)})`, 9);
    });
    if (rows.length > CH.rows) text(`+${rows.length - CH.rows} more`, x + CH.colW / 2, CH.y + 14 + CH.rows * CH.rowH - 2, '#9a917c', 6);
  }
  // what the chosen item is
  const r = pantryRows(pr, m.tab)[m.cur];
  if (r) wrap(ITEMS[r.id].desc, PM.w - 30, 6.2).slice(0, 2).forEach((ln, i) => text(ln, VW / 2, PM.y + PM.h - 50 + i * 8, '#c8c0d8', 6.2));
  for (const B of [PB.one, PB.stack, PB.all, PB.take]) {
    const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 5); ctx.stroke();
    text(B.label, B.x + B.w / 2, B.y + B.h / 2 + 0.5, B.col || '#f4ecd8', 6.8);
  }
  text('←→ bag / chest · ↑↓ choose · Enter move one across · X move the stack · Esc close', VW / 2, PM.y + PM.h + 10, '#9a917c', 6.5);
}

// ---------------------------------------------------------------- planting
function plantMenu(i) { return { type: 'plant', plot: i, cur: 0, scroll: 0 }; }
const seedIds = pr => Object.keys(ITEMS).filter(id => ITEMS[id].kind === 'seed' && itemCount(pr, id) > 0);
function updatePlant(game, m) {
  const pr = game.profile, list = seedIds(pr), nav = panelNav(m, list.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (hit('KeyR') && list[m.cur]) { plantRow(game, m.plot, list[m.cur]); return; }   // R: the whole row
  if (!nav.ok || !list[m.cur]) return;
  const id = list[m.cur]; addItem(pr, id, -1);
  const fresh = farmOf(pr)[m.plot] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; game.closeMenu();
  if (fertilize(pr, fresh)) game.toast('Fertilizer worked into the soil: faster, and one more crop', '#b8ff8a');
  farmXp(game, 2); game.save();
  game.toast(`Planted ${ITEMS[ITEMS[id].crop].name} — now water it (Enter)`, '#8fffb0');
}
// PLANT THE ROW (R in the seed list): the chosen seed goes into this plot and every empty, tilled plot next to it in the same
// row of the same field, outwards both ways until a planted or rough plot, the row's end, or the seeds run out
function plantRow(game, i, id) {
  const pr = game.profile, farm = farmOf(pr), c = farmPlots()[i], plots = [i];
  for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) {
    const Q = farm[j], cj = farmPlots()[j];
    if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || !Q || !Q.tilled || Q.crop || plotLocked(pr, j) || !plotOpen(pr, j)) break;
    plots.push(j);
  }
  let n = 0, fert = 0;
  for (const j of plots) {
    if (itemCount(pr, id) <= 0) break;
    addItem(pr, id, -1); const fresh = farm[j] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; n++;
    if (fertilize(pr, fresh)) fert++;
    const cj = farmPlots()[j]; game.world.rings.push({ x: cj.x, y: cj.y, r: 12, t: -40 * n, col: '#8fffb0' });
  }
  if (game.menu && game.menu.type === 'plant') game.closeMenu();   // (only the seed list: a friend's planting must not shut the host's own menu)
  farmXp(game, 2 * n); game.save();
  game.toast(`Planted ${n} × ${ITEMS[ITEMS[id].crop].name}${fert ? ` (${fert} fertilized)` : ''} — now water ${n > 1 ? 'them' : 'it'} (Enter)`, '#8fffb0');
}
function drawPlant(game, m, now) {
  const pr = game.profile;
  panelMenu(m, { title: `FARM PLOT ${m.plot + 1}`, rows: seedIds(pr).map(id => ({ icon: itemIcon(id), name: ITEMS[id].name, sub: ITEMS[id].desc, right: `×${itemCount(pr, id)}` })),
    empty: 'No seeds — the Grocer in the village sells them.', keys: '↑↓ choose · Enter plant · R plant the row · Esc close' }, now);
}

// ---------------------------------------------------------------- wardrobe: restyle the house
function wardrobeMenu() { return { type: 'wardrobe', cur: 0, scroll: 0 }; }
function wardrobeRows(pr) {
  const H = homeOf(pr);
  return [
    { k: 'layout', draw: HOUSE_ROW, name: `Style: ${(HOME_STYLES[H.layout] || HOME_STYLES[0]).name} (${(H.layout % HOME_LAYOUTS.length) + 1} of ${HOME_LAYOUTS.length})`, sub: '← → change the floor, walls and rug' },
    { k: 'tint', icon: ITEM2_BASE + 979, name: `Colours: ${HOME_TINTS[H.tint || 0].name}`, sub: '← → change the floor and wall colours' },
    { k: 'rest', icon: ITEM2_BASE + 1071, name: 'Rest in bed', sub: 'restore HP and MP and save the game' },
  ];
}
function updateWardrobe(game, m) {
  const pr = game.profile, H = homeOf(pr), rows = wardrobeRows(pr);
  const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0;
  const nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const restyle = () => { game.save(); const w = game.world; if (w && w.home) { const out = game.outside; game.world = out; game.outside = null; out.player = w.player; out.actors.push(...w.actors.filter(a => a === w.player || (a.ally && a.owner === w.player))); enterHome(game); game.menu = m; } };
  if (r.k === 'layout' && (lr || nav.ok)) { H.layout = (H.layout + (lr || 1) + HOME_LAYOUTS.length) % HOME_LAYOUTS.length; restyle(); }
  if (r.k === 'tint' && (lr || nav.ok)) { H.tint = ((H.tint || 0) + (lr || 1) + HOME_TINTS.length) % HOME_TINTS.length; restyle(); }
  if (r.k === 'rest' && nav.ok) { const p = game.world.player; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; const fed = healFeeds(game, 1); game.save(); game.toast(`Rested — HP and MP restored${fedNote(fed)}, game saved`, '#ffe9a8'); }
}
function drawWardrobe(game, m, now) { panelMenu(m, { title: 'WARDROBE', rows: wardrobeRows(game.profile), keys: '↑↓ choose · ←→ change · Enter select · Esc close' }, now); }

// ---------------------------------------------------------------- the Farm Board (farming stats)
// (the screen itself: farmboard.js)

;
// ==== js/rainyday.js ====
'use strict';
// RAINY DAYS: about one real day in four (fixed by the date, so friends share the weather) it rains overnight in Hearthvale.
// The first time your farm is looked after that day (home.js ripeTick, once a second wherever you are), every crop that is
// planted and still growing is watered for you: the normal soak, or a full day for the rare crops. A soft message says how
// many plots the rain watered. Ripe crops and empty plots are left as they are.
const RAIN = { chance: 25, force: null };   // per cent of days (force: true / false for tests only)
function isRainDay(d = dayNo()) {   // a well-mixed hash of the day, so rainy days come in loose, natural runs
  if (RAIN.force != null) return RAIN.force;
  let x = Math.imul(d ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
  return ((x >>> 0) % 100) < RAIN.chance;
}
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { rainTick(game); return rt(game, dt); };
}
function rainTick(game) {
  const pr = game.profile, today = dayNo(); if (!pr || pr.rainDay === today) return;
  pr.rainDay = today; if (!isRainDay(today) || !pr.farm) return;
  const F = farmer(pr); let n = 0;
  pr.farm.forEach(P => {
    if (!P || !P.crop || plotProgress(P, pr) >= 1) return;
    settlePlot(P, pr); P.wet = Math.max(P.wet || 0, Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(F.sk.soak))); n++;
  });
  if (n) { game.toast(`It rained overnight: the rain watered ${n} plot${n > 1 ? 's' : ''} on your farm`, '#9fd8ff'); game.save(); }
}
// DRY SOIL: a crop on dry soil grows at a quarter of the pace (home.js DRY_GROW). When planted, still-growing crops on your
// farm dry out (their watering wore off), one soft message says so: once per dry spell, not again until they have been
// watered (or rained on) and dried out once more. Checked with the ripe check, once a second.
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { const r = rt(game, dt); dryTick(game); return r; };
}
function dryTick(game) {
  const pr = game.profile; if (!pr || !pr.farm) return;
  const dry = []; pr.farm.forEach((P, i) => { if (P && P.crop && P.wet > 0 && plotProgress(P, pr) < 1 && !plotWet(P)) dry.push(i); });   // (P.wet > 0: it was watered once; a fresh seed isn't 'dried')
  const was = pr.dryTold || [];
  const newly = dry.filter(i => !was.includes(i));
  pr.dryTold = dry;   // (a plot leaves the list when watered, so it can be told about again next time)
  if (!newly.length || game.dryAt && Date.now() - game.dryAt < 60000) return;   // (at most one message a minute)
  game.dryAt = Date.now();
  const names = [...new Set(newly.map(i => ITEMS[pr.farm[i].crop].name.toLowerCase()))].join(', ');
  game.toast(`The soil has dried around your ${names}: water ${newly.length > 1 ? 'them' : 'it'} to keep growing at full pace`, '#c8b48a');
}
// On a rainy day the little sky in the clock (daynight.js drawClock) shows it: a soft grey veil and a light drizzle, only
// inside its window, so the world itself stays clear and calm.
{
  const dc = drawClock;
  drawClock = (now) => {
    const r = dc(now); if (!GAME.profile || !isRainDay()) return r;
    // (2026-12-03: the sky now sits in the area banner, its two ends fading out: daynight.js CLOCK_SKY says where it is this
    // frame, the veil fades with it, and the drops keep to the part that is fully shown)
    const C = typeof CLOCK_SKY !== 'undefined' && CLOCK_SKY.w ? CLOCK_SKY : null; if (!C) return r;
    const f = typeof CLOCK_BN !== 'undefined' ? CLOCK_BN.fade : 0.18, x0 = C.x, y0 = C.y, H = C.h, W = Math.round(C.w * (1 - 2 * f)), xd = x0 + Math.round(C.w * f);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, C.w, H); ctx.clip();
    const vg = ctx.createLinearGradient(x0, 0, x0 + C.w, 0);
    vg.addColorStop(0, 'rgba(70,80,100,0)'); vg.addColorStop(f, 'rgba(70,80,100,0.28)'); vg.addColorStop(1 - f, 'rgba(70,80,100,0.28)'); vg.addColorStop(1, 'rgba(70,80,100,0)');
    ctx.fillStyle = vg; ctx.fillRect(x0, y0, C.w, H);
    ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 1;
    // drops falling at a slant, each on its own loop
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 37) % W), sp = 0.04 + (i % 3) * 0.008, yy = ((now * sp + i * 23) % (H + 8)) - 4, xx = xd + ((sx - now * sp * 0.35) % W + W) % W;
      ctx.beginPath(); ctx.moveTo(xx, y0 + yy); ctx.lineTo(xx - 1.5, y0 + yy + 4); ctx.stroke();
    }
    ctx.restore(); return r;
  };
}

;
// ==== js/shop.js ====
'use strict';
// Village merchants, paid in gold (monsters drop it; selling loot earns it).
//   Smith  (shop_gear) — a fresh set of gear every hour, one piece per slot at your level's rank (weapons for your
//                        class); buys the gear waiting in your storage.
//   Grocer (shop_item) — potions, bread and seeds; buys goods, crops and food from your bag.

function shopMenu(role) { return { type: 'shop', role, tab: 0, cur: 0, scroll: 0, confirm: null }; }
const SHOP_TABS = ['BUY', 'SELL'];
const potionIdx = sub => { const L = Z2_GOODS.filter(it => it.sub === sub && !/bread/i.test(it.name)).sort((a, b) => a.lv - b.lv); return L[0] && L[0].idx; };   // (one Zenonia 2 MP item is called Bread — skip it next to our own bread)
const POTION_PRICE = { 10: 30, 11: 45, 12: 30, 26: 40 };
const goodsSell = it => 3 + (it.tier || 0) * 5 + (GOODS_USE[it.sub] ? 6 : 0);

// the Smith's stock: seeded by the hour so it changes over time but not every visit
function smithStock(pr) {
  const hour = Math.floor(Date.now() / 3600000), R = seededRng(hour * 31 + (pr.cls + 1) * 977);
  const tier = clamp(Math.floor(((pr.lv || 1) - 1) / 7), 0, 6);
  const keep = Math.random; Math.random = R;   // makeGear rolls with Math.random: borrow the seeded one
  try { return GEAR_SLOTS.map(slot => { const g = makeGear(slot, clamp(tier + (R() < 0.25 ? 1 : 0), 0, 9), pr.cls); g.uid = 'shop' + hour + slot; return g; }); }
  finally { Math.random = keep; }
}
// THE OUTPOST MERCHANTS: the Weaponsmith (three weapons for your class, a rank apart) and the Armorer (helm, armour, boots,
// accessory, trinket). Their stock is seeded by the hour and the town, and never below the town's rank floor
// (the further west the town, the better the goods: Mossbrook E, Duskhollow D, Cloudhold B, Frostmere S).
const TOWN_FLOOR = [1, 2, 4, 6];
const townHere = game => { const O = game.world && game.world.player && outpostAt(game.world.player.x); return O ? O.i : 0; };
function townStock(pr, kind, ti) {
  const hour = Math.floor(Date.now() / 3600000), R = seededRng(hour * 53 + ti * 7919 + (pr.cls + 1) * 131 + (kind === 'weapon' ? 1 : 2));
  const base = Math.max(clamp(Math.floor(((pr.lv || 1) - 1) / 7), 0, 6), TOWN_FLOOR[ti] || 0);
  const slots = kind === 'weapon' ? ['weapon', 'weapon', 'weapon'] : ['head', 'body', 'boots', 'accessory', 'trinket'];
  const up = (i) => kind === 'weapon' ? i : i === slots.length - 1 ? 1 : R() < 0.3 ? 1 : 0;   // weapons: one each of three ranks
  const keep = Math.random; Math.random = R;
  try { return slots.map((slot, i) => { const g = makeGear(slot, clamp(base + up(i), 0, 9), pr.cls); g.uid = `tshop${ti}${kind}${hour}_${i}`; return g; }); }
  finally { Math.random = keep; }
}
const GEAR_SHOPS = { shop_gear: null, shop_weapon: 'weapon', shop_armor: 'armor' };
const gearPrice = g => Math.round(30 * Math.pow(g.tier + 1, 2) + gearScore(g) * 2);
function shopRows(game, m) {
  const pr = game.profile;
  if (m.role in GEAR_SHOPS && m.tab === 2) return repairRows(game);   // REPAIR (durability.js)
  if (m.role in GEAR_SHOPS) {
    const kind = GEAR_SHOPS[m.role], fits = g => !kind || (kind === 'weapon') === (g.slot === 'weapon');   // each buys its own kind
    if (m.tab === 0) {
      const bought = new Set(pr.shopBought || []);
      return (kind ? townStock(pr, kind, townHere(game)) : smithStock(pr)).filter(g => !bought.has(g.uid)).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `${SLOT_LABEL[g.slot]} · ${gearLines(g).slice(0, 2).join(' · ')}${isUpgrade(pr, g) ? ' · ▲ upgrade' : ''}`, right: `${gearPrice(g)} G`, col: rankColor(g.tier), rightCol: (pr.gold || 0) >= gearPrice(g) ? '#ffd23f' : '#8a6a4a' }));
    }
    const worn = new Set(Object.values(pr.eq || {})), bag = pr.gear.filter(g => !worn.has(g.uid) && fits(g)), S = [...bag, ...((pr.storage || {}).gear || []).filter(fits)].filter(g => !(pr.gearLock || []).includes(g.uid));   // (locked gear is never offered: invextras.js)
    return S.slice().sort((a, b) => b.tier - a.tier).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `from your ${bag.includes(g) ? 'bag' : 'storage'} · ${SLOT_LABEL[g.slot]}`, right: `+${sellGear(g)} G`, col: rankColor(g.tier) }));
  }
  if (m.tab === 0) {
    const out = [];
    for (const sub of [10, 12, 11, 26]) { const idx = potionIdx(sub); if (idx != null) out.push({ goods: idx, icon: ITEM2_BASE + idx, name: Z2_ITEM[idx].name, sub: GOODS_USE[sub].what, right: `${POTION_PRICE[sub]} G`, price: POTION_PRICE[sub] }); }
    for (const id of ['bread', 'rope', 'seed_wheat', 'seed_carrot', 'seed_tomato', 'seed_berry', 'seed_lettuce', 'seed_nectarine', 'seed_pumpkin', 'seed_moonflower', 'seed_dragonfruit', seasonWeek(pr).seed]) out.push({ item: id, icon: itemIcon(id), name: ITEMS[id].name, sub: ITEMS[id].desc, right: `${ITEMS[id].price} G`, price: ITEMS[id].price });
    for (const r of out) r.rightCol = (pr.gold || 0) >= r.price ? '#ffd23f' : '#8a6a4a';
    return out;
  }
  const out = [];
  for (const e of goodsList(pr)) {
    if (e.it.home) { const I = ITEMS[e.it.home]; if (I.sell) out.push({ item: e.it.home, icon: itemIcon(e.it.home), name: `${I.name}  ×${e.n}`, sub: I.desc, right: `+${I.sell} G`, value: I.sell }); }
    else out.push({ goods: e.idx, icon: ITEM2_BASE + e.idx, name: `${e.it.name}  ×${e.n}`, sub: goodsInfo(e.idx), right: `+${goodsSell(e.it)} G`, value: goodsSell(e.it) });
  }
  return out;
}
function updateShop(game, m) {
  const pr = game.profile, rows = shopRows(game, m), nav = panelNav(m, rows.length, m.role in GEAR_SHOPS ? 3 : 2), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (m.tab === 2) { repairPick(game, r); return; }
  if (m.tab === 0) {   // buy
    const price = r.ref ? gearPrice(r.ref) : r.price;
    if ((pr.gold || 0) < price) { game.toast(`Not enough gold (${price} G)`, '#ff8a8a'); return; }
    pr.gold -= price;
    if (r.ref) {
      const g = { ...r.ref, uid: uid() }; (pr.shopBought = pr.shopBought || []).push(r.ref.uid);
      pr.gear.push(g);
      const up = equipBest(pr).includes(g);
      game.toast(up ? `Bought and equipped ${g.name}` : `Bought ${g.name} — it's in your bag`, up ? '#8fffd0' : '#ffe9a8');
      game.refreshPlayer();
    } else if (r.goods != null) { pr.goods = pr.goods || {}; pr.goods[r.goods] = (pr.goods[r.goods] || 0) + 1; game.toast(`Bought ${r.name}`, '#ffe9a8'); }
    else { addItem(pr, r.item, 1); game.toast(`Bought ${ITEMS[r.item].name}`, '#ffe9a8'); }
  } else {             // sell
    if (r.ref) { const list = pr.gear.includes(r.ref) ? pr.gear : pr.storage.gear; list.splice(list.indexOf(r.ref), 1); pr.gold = (pr.gold || 0) + sellGear(r.ref); game.toast(`Sold ${r.ref.name} for ${sellGear(r.ref)} G`, '#ffd23f'); }
    else if (r.item) { addItem(pr, r.item, -1); pr.gold = (pr.gold || 0) + r.value; game.toast(`Sold ${ITEMS[r.item].name} for ${r.value} G`, '#ffd23f'); }
    else { if (--pr.goods[r.goods] <= 0) delete pr.goods[r.goods]; pr.gold = (pr.gold || 0) + r.value; game.toast(`Sold for ${r.value} G`, '#ffd23f'); }
  }
  game.save();
}
function drawShop(game, m, now) {
  const pr = game.profile, smith = m.role in GEAR_SHOPS, town = OUTPOSTS[townHere(game)];
  const title = { shop_gear: 'SMITHY · WEAPONS & ARMOUR', shop_weapon: `WEAPONSMITH · ${town ? town.name.toUpperCase() : ''}`, shop_armor: `ARMORER · ${town ? town.name.toUpperCase() : ''}` }[m.role] || 'GENERAL STORE';
  panelMenu(m, { title, gold: pr.gold || 0, tabs: smith ? [...SHOP_TABS, 'REPAIR'] : SHOP_TABS, rows: shopRows(game, m),
    empty: m.tab === 0 ? 'Sold out — new stock arrives every hour.' : m.tab === 2 ? 'Everything you carry is in good repair.' : smith ? 'No gear in your storage to sell.' : 'Nothing in your bag to sell.',
    info: m.tab === 0 && smith ? (m.role === 'shop_gear' ? 'New stock every hour · ranks follow your level' : `New stock every hour · rank ${RANKS[TOWN_FLOOR[townHere(game)] || 0]} or better here`) : '', keys: smith ? '←→ buy / sell / repair · ↑↓ choose · Enter confirm · Esc close' : m.tab === 1 ? '←→ buy / sell · ↑↓ choose · Enter sell one · R sell the stack · Esc close' : '←→ buy / sell · ↑↓ choose · Enter confirm · Esc close' }, now);
}

;
// ==== js/season.js ====
'use strict';
// THE SEASON: 28 real days from the day you first see it, with one bar that nearly everything you do fills. Fights, daily
// contracts, attendance, the Black Hole Lord, harvests and farm orders all count, so a quiet day on the farm still moves
// it. Each tier holds a reward: the 5th an Old Bone (pet.js), the 30th a top-rank card. Kills and ordinary harvests are capped each day, so steady
// play across the month reaches tier 30 and one long session doesn't. Open it with P or the pill at the bottom left.
// Each of the four weeks has a theme (SEASON_WEEKS): one element hits harder, the Grocer sells that week's seed, and its
// meal prepares you for that week's Black Hole Lord.
// Any harvest can turn up a PRIZE CROP with a score out of 100, and your best one is judged at the HARVEST FESTIVAL when
// the season ends.
// pr.season = { no, start, pts, got, day, kills, farm, week, prize: { crop, score } }: got is the highest tier claimed.
const SEASON = {
  days: 28, tiers: 30, per: 200, capKills: 120, capFarm: 80,
  pts: { kill: 1, chest: 5, cave: 30, rift: 30, login: 20, contract: 25, order: 15, harvest: 3, moonflower: 60, dragonfruit: 150, lord: 150 },
  page: { x: 36, y: 50, w: 568, h: 282 }, frame: { x: 26, y: 42, w: 588, h: 298 }, tw: 54, th: 58, gap: 2,
  btn: { x: 504, y: 289, w: 92, h: 30 }, pill: { x: 6, y: VH - 76, w: 74, h: 16 },
};
const SEASON_WEEKS = [
  { name: 'Frost Week', el: 'ice', col: '#7fd6ff', crop: 'frostberry', seed: 'seed_frostberry', meal: 'froststew', lord: 'Frost Lord', mate: 'wheat' },
  { name: 'Ember Week', el: 'fire', col: '#ff7a2f', crop: 'emberroot', seed: 'seed_emberroot', meal: 'embercurry', lord: 'Ember Lord', mate: 'meat' },
  { name: 'Storm Week', el: 'lightning', col: '#c8a0ff', crop: 'stormcorn', seed: 'seed_stormcorn', meal: 'stormloaf', lord: 'Storm Lord', mate: 'wheat' },
  { name: 'Gale Week', el: 'wind', col: '#8fe8a0', crop: 'galeleaf', seed: 'seed_galeleaf', meal: 'galetart', lord: 'Gale Lord', mate: 'berry' },
];
const PRIZE = { chance: 0.08, rareChance: 0.35, rare: 30, roll: 60, farmLv: 0.5, grades: [[80, 'Golden', 50], [50, 'Giant', 25], [0, 'Big', 10]] };
const prizeGrade = score => PRIZE.grades.find(g => score >= g[0]);
const prizeName = P => `${prizeGrade(P.score)[1]} ${ITEMS[P.crop].name}`;
const SEASON_BONUS = { el: 1.5, lordHit: 2, lordGuard: 0.5 };
// a week's crop takes one real day, like the rare crops (home.js), and its meal is for you to choose, not Auto Feast
for (const [i, [cropName, seedName, mealName, fxName, fx]] of [
  ['Frostberry', 'Frostberry Seeds', 'Frostberry Stew', 'Frostbound', { hp: 0.3, guard: 0.7 }],
  ['Emberroot', 'Emberroot Seeds', 'Emberroot Curry', 'Kindled', { atk: 0.4, crit: 10 }],
  ['Stormcorn', 'Stormcorn Seeds', 'Stormcorn Loaf', 'Charged', { spell: 1.5, mpr: 2 }],
  ['Galeleaf', 'Galeleaf Seeds', 'Galeleaf Tart', 'Windswept', { speed: 1.3, crit: 15 }],
].entries()) {
  const W = SEASON_WEEKS[i], ic = 34 + i * 3;
  ITEMS[W.crop] = { name: cropName, icon: ic, kind: 'rare', hunger: 0, sell: 100, desc: `Only sold in ${W.name}. Too rare to eat raw: cook it.` };
  ITEMS[W.seed] = { name: seedName, icon: ic + 1, kind: 'seed', crop: W.crop, price: 300, sell: 60, desc: `1 real day · only sold in ${W.name} · 3–4 crops.` };
  ITEMS[W.meal] = { name: mealName, icon: ic + 2, kind: 'meal', hunger: 60, sell: 300, desc: `Eat it before facing the ${W.lord}.` };
  CROPS[W.crop] = { grow: 864e5, yield: [3, 4], col: W.col, long: true, xp: 50 };
  MEAL_FX[W.meal] = { slot: 'meal', name: fxName, dur: 1200000, rare: true, ...fx };
  RECIPES.push({ out: W.meal, n: 1, need: { [W.crop]: 2, [W.mate]: 2 } });
}
let seasonWk = null;   // this week's theme, set each frame (seasonTick)
const seasonWeekNo = S => Math.min(3, Math.floor((dayNo() - S.start) / 7));
const seasonWeek = pr => SEASON_WEEKS[seasonWeekNo(seasonState(pr))];
// the week's element hits harder for you, and with the week's meal in you, its Lord takes double and deals half
function seasonDamage(att, def, opts) {
  const W = seasonWk; if (!W || (window.GAME && GAME.scene === 'arena')) return 1;
  let k = att.kind === 'player' && opts.el === W.el ? SEASON_BONUS.el : 1;
  if (att.weeklyLord || def.weeklyLord) { const M = GAME.profile && GAME.profile.meal; if (M && M.id === W.meal && M.ms > 0) k *= def.weeklyLord ? SEASON_BONUS.lordHit : SEASON_BONUS.lordGuard; }
  return k;
}
function seasonState(pr) {
  const today = dayNo(); let S = pr.season;
  if (!S) S = pr.season = { no: 1, start: today, pts: 0, got: 0, day: today, kills: 0, farm: 0 };
  if (S.day !== today) { S.day = today; S.kills = 0; S.farm = 0; }
  return S;
}
const seasonTier = S => Math.min(SEASON.tiers, Math.floor(S.pts / SEASON.per));
const seasonDaysLeft = S => Math.max(0, SEASON.days - (dayNo() - S.start));
// tier 30 a top-rank card; every tenth a Dragonfruit seed and a card, every fifth a Moonflower seed and a card; otherwise
// coins and gold in turn
function seasonReward(pr, t) {
  const rank = ZONES[storyZone(pr)].ranks[1];
  if (t === SEASON.tiers) return { coins: 100, card: 9 };
  if (t % 10 === 0) return { item: 'seed_dragonfruit', card: Math.min(9, rank + 1) };
  if (t === 5 && !pr.drake) return { egg: true, card: rank };
  if (t % 5 === 0) return { item: 'seed_moonflower', card: rank };
  return t % 2 ? { gold: 500 + t * 100 } : { coins: 4 + Math.floor(t / 3) };
}
function seasonPay(game, t) {
  const pr = game.profile, R = seasonReward(pr, t);
  if (R.coins) pr.coins = (pr.coins || 0) + R.coins;
  if (R.gold) pr.gold = (pr.gold || 0) + R.gold;
  if (R.item) addItem(pr, R.item, 1);
  if (R.egg) giveDrakeEgg(game);
  if (R.card != null) game.pickup({ kind: 'card', item: makeCard(pick(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id])), R.card) });
}
function seasonClaim(game) {
  const pr = game.profile, S = seasonState(pr), top = seasonTier(S), from = S.got; if (top <= from) return 0;
  for (let t = from + 1; t <= top; t++) seasonPay(game, t);
  S.got = top; game.save();
  return top - from;
}
// a finished season pays what was left unclaimed, then the next one starts
function seasonTick(game) {
  const pr = game.profile, S = seasonState(pr), wk = seasonWeekNo(S); seasonWk = SEASON_WEEKS[wk];
  if (S.week !== wk) { S.week = wk; game.toast(`${seasonWk.name}! ${ELEMENTS[seasonWk.el].name} hits ${Math.round((SEASON_BONUS.el - 1) * 100)}% harder · the Grocer has ${ITEMS[seasonWk.seed].name}`, seasonWk.col); }
  if (dayNo() - S.start < SEASON.days) return;
  const n = typeof seasonMail === 'function' ? seasonMail(game) : seasonClaim(game), fest = seasonFestival(game, S);
  pr.season = { no: S.no + 1, start: dayNo(), pts: 0, got: 0, day: dayNo(), kills: 0, farm: 0 };
  game.toast(`Season ${S.no} is over${n ? ` · ${n} rewards sent to your mailbox` : ''}${fest} · Season ${S.no + 1} begins!`, '#ffd23f'); game.save();
}
function seasonGain(game, n, cap) {
  const pr = game.profile; if (!pr) return;
  const S = seasonState(pr), was = seasonTier(S);
  if (cap) { const lim = SEASON[cap === 'kills' ? 'capKills' : 'capFarm']; n = Math.min(n, lim - S[cap]); if (n <= 0) return; S[cap] += n; }
  S.pts += n; const now = seasonTier(S);
  if (now > was) game.toast(`SEASON TIER ${now} reached! Claim it with P`, '#ffd25a');
}
// the same events the Guild's quests hear (quests.js questEvent)
function seasonEvent(game, type) {
  const P = SEASON.pts;
  if (type === 'kill') seasonGain(game, P.kill, 'kills'); else if (P[type] && type !== 'login') seasonGain(game, P[type]);
}
function seasonHarvest(game, crop) {
  const long = CROPS[crop].long, pr = game.profile;
  if (long) seasonGain(game, SEASON.pts[crop] || SEASON.pts.harvest); else seasonGain(game, SEASON.pts.harvest, 'farm');
  if (Math.random() >= (long ? PRIZE.rareChance : PRIZE.chance)) return;
  const S = seasonState(pr), score = Math.min(100, randi(1, PRIZE.roll) + (long ? PRIZE.rare : 0) + Math.floor(farmer(pr).lv * PRIZE.farmLv)), P = { crop, score }, best = !S.prize || score > S.prize.score;
  if (best) S.prize = P;
  game.toast(`PRIZE CROP! ${prizeName(P)}, scored ${score}${best ? ' · your best this season' : ` · your best is ${S.prize.score}`}`, '#ffd25a');
}
// when the season ends, the best prize crop is judged: more coins for a better grade, and a card a rank up for Golden
function seasonFestival(game, S) {
  if (!S.prize) return ''; const pr = game.profile, [, name, coins] = prizeGrade(S.prize.score), top = name === 'Golden';
  pr.coins = (pr.coins || 0) + coins;
  if (top) game.pickup({ kind: 'card', item: makeCard(pick(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id])), Math.min(9, ZONES[storyZone(pr)].ranks[1] + 1)) });
  return ` · Harvest Festival: ${prizeName(S.prize)} wins ${coins} coins${top ? ' and a card' : ''}`;
}
function seasonMenu() { return { type: 'season', t: 0 }; }
function updateSeason(game, m, dt) {
  m.t += dt; const B = SEASON.btn, S = seasonState(game.profile), can = seasonTier(S) > S.got;
  if (m.t > 150 && hit(...KEYS_BACK, 'KeyP')) { game.closeMenu(); return; }
  if (!(m.t > 150 && (hit(...KEYS_OK, 'Space') || clicked(B.x, B.y, B.w, B.h)))) return;
  if (!can) { game.closeMenu(); return; }
  seasonClaim(game); m.flash = 400;
  if (typeof SFX !== 'undefined' && SFX.smite) SFX.smite();
}
function drawSeasonTile(pr, S, t, now) {
  const C = SEASON, i = t - 1, T = { x: C.page.x + 6 + (i % 10) * (C.tw + C.gap), y: C.page.y + 6 + Math.floor(i / 10) * (C.th + C.gap), w: C.tw, h: C.th };
  const top = seasonTier(S), R = seasonReward(pr, t), claimed = t <= S.got, ready = !claimed && t <= top, big = R.card != null, cx = T.x + T.w / 2;
  ctx.save(); if (ready) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = (5 + 3 * Math.sin(now / 200)) * RES; }
  const g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h); g.addColorStop(0, ready ? '#5a4a28' : big ? '#523622' : '#422c1c'); g.addColorStop(1, ready ? '#2a2214' : '#24180f');
  ctx.fillStyle = g; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill(); ctx.restore();
  ctx.strokeStyle = ready ? '#ffd860' : big ? goldFrameGrad(T.y, T.h) : '#6a5440'; ctx.lineWidth = ready ? 1.5 : 0.9; rrect(ctx, T.x + 0.5, T.y + 0.5, T.w - 1, T.h - 1, 4); ctx.stroke();
  petInk(`${t}`, T.x + 5, T.y + 7.5, ready ? '#ffe9a8' : '#c8d0e0', 7.5);
  const cy = T.y + 27;
  if (R.card != null) {   // a face-down card, with the seed beside it
    const x = cx - (R.item || R.egg ? 17 : 9), col = t === C.tiers ? rankColor(9, now) : rankSolid(R.card);
    ctx.fillStyle = '#302014'; rrect(ctx, x, cy - 13, 18, 26, 2.5); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, cy - 12.5, 17, 25, 2.5); ctx.stroke();
    text('?', x + 9, cy, rankSolid(R.card), 11);
    if (R.egg) drawDrakeEgg(cx + 12, cy, 0.7); else if (R.item) iconCentered('items', itemIcon(R.item), cx + 12, cy, 18);
    petInk(R.item || R.egg ? RANKS[R.card] : `${RANKS[R.card]} · ×${R.coins}`, cx, T.y + T.h - 7, rankSolid(R.card), 7, 'center');
  } else if (R.coins) { coinIcon(cx, cy, 16); petInk(`×${R.coins}`, cx, T.y + T.h - 7, '#ffd23f', 8, 'center'); }
  else { iconCentered('items', homeIcon(21), cx, cy, 16); petInk(`${R.gold} G`, cx, T.y + T.h - 7, '#f0e6d2', 7.5, 'center'); }
  if (claimed) { ctx.fillStyle = 'rgba(6,8,14,0.6)'; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill(); drawLoginStamp(T); }
}
function drawSeason(game, m, now) {
  const C = SEASON, pr = game.profile, S = seasonState(pr), top = seasonTier(S), B = C.btn, can = top > S.got, full = top >= C.tiers, k = full ? 1 : (S.pts % C.per) / C.per, days = seasonDaysLeft(S);
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`SEASON ${S.no}`, VW / 2, 22, 17, now);
  drawIronFrame(C.frame); drawSlatePage(C.page);
  for (let t = 1; t <= C.tiers; t++) drawSeasonTile(pr, S, t, now);
  const x = C.page.x + 8, by = B.y + 2, bw = 300, f = Math.max(0, bw - 2) * k;
  drawPix(pixText(`TIER ${top} OF ${C.tiers}`, fontPx(10), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, by + 4, 'left');
  petInk(`${days} day${days === 1 ? '' : 's'} left`, x + bw, by + 4, '#c8d0e0', 8, 'right');
  ctx.fillStyle = '#160f09'; rrect(ctx, x, by + 12, bw, 8, 3); ctx.fill();
  const g = ctx.createLinearGradient(0, by + 12, 0, by + 20); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#ffd25a'); g.addColorStop(1, '#a8681a');
  ctx.fillStyle = g; if (f > 0) { rrect(ctx, x + 1, by + 13, Math.max(4, f), 6, 2); ctx.fill(); }
  ctx.strokeStyle = '#7a6450'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, by + 12.5, bw - 1, 7, 3); ctx.stroke();
  const W = seasonWeek(pr), M = pr.meal, ready = M && M.id === W.meal && M.ms > 0, wy = C.page.y + 188;
  ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, C.page.x + 6, wy, C.page.w - 12, 42, 4); ctx.fill(); ctx.strokeStyle = W.col; ctx.lineWidth = 1; rrect(ctx, C.page.x + 6.5, wy + 0.5, C.page.w - 13, 41, 4); ctx.stroke();
  iconCentered('items', itemIcon(W.crop), C.page.x + 26, wy + 21, 26);
  drawPix(pixText(`WEEK ${seasonWeekNo(S) + 1} · ${W.name.toUpperCase()}`, fontPx(10), 700, ['#ffffff', W.col, W.col], '#14100c'), C.page.x + 44, wy + 10, 'left');
  petInk(`${ELEMENTS[W.el].name} skills hit ${Math.round((SEASON_BONUS.el - 1) * 100)}% harder · plant ${ITEMS[W.seed].name} from the Grocer`, C.page.x + 44, wy + 23, '#f0e6d2', 7.5, 'left', false);
  petInk(`${ITEMS[W.meal].name}: the ${W.lord} takes double damage and deals half${ready ? ' · ACTIVE' : ''}`, C.page.x + 44, wy + 33, ready ? '#8fffb0' : '#c8d0e0', 7.5, 'left', false);
  petInk(full ? 'Every tier reached!' : `${S.pts % C.per} / ${C.per} to the next tier`, x, by + 28, '#f0e6d2', 7.5, 'left', false);
  petInk(S.prize ? `Best crop: ${prizeName(S.prize)} · ${S.prize.score}` : 'No prize crop yet', x + bw, by + 28, S.prize ? '#ffd27a' : '#9aa4b8', 7.5, 'right', false);
  popupButton({ ...B, label: can ? `CLAIM ${top - S.got}` : 'CLOSE', primary: can, col: '#ffd860' }, now);
  if (m.flash > 0) { m.flash -= 16; ctx.fillStyle = `rgba(255,236,170,${Math.max(0, m.flash / 400) * 0.35})`; ctx.fillRect(0, 0, VW, VH); }
  text('Fights · contracts · attendance · harvests · farm orders · the Black Hole Lord all fill the bar', VW / 2, C.frame.y + C.frame.h + 10, '#ffe9d8', 7.5);
}
// the pill at the bottom left: your tier and a little bar, pulsing when a reward waits. Click it, or press P
function drawSeasonPill(game, now) {
  const C = SEASON, P = C.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu) return;
  const S = seasonState(pr), top = seasonTier(S), can = top > S.got, k = top >= C.tiers ? 1 : (S.pts % C.per) / C.per;
  ctx.save(); if (can) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = (4 + 3 * Math.sin(now / 200)) * RES; }   // (it glows while a tier waits)
  hudPill(P, '#e8be64', can ? 'P: CLAIM!' : `P: Tier ${top}`, can ? '#ffe9a8' : '#f0e6d2', P.y + 6); ctx.restore();   // (hud.js)
  // on a touch screen the left pills are not drawn (touch.js), so the bar would float alone across the joystick (2026-11-20)
  if (typeof TOUCH !== 'undefined' && TOUCH.on && P.x < 120 && game.scene === 'world') return;
  const bx = P.x + P.h - 1, bw = P.x + P.w - 5 - bx;   // (the progress line, beside the key badge)
  ctx.fillStyle = '#05030a'; ctx.fillRect(bx, P.y + 11.5, bw, 2); ctx.fillStyle = '#ffd25a'; ctx.fillRect(bx, P.y + 11.5, bw * k, 2);
}

;
// ==== js/tower.js ====
'use strict';
// THE ABYSS TOWER: an endless climb with a personal best. Each floor is a sealed copy of a zone: clear every monster and
// the next floor opens, harder than the last, with a breather of healing between. Every fifth floor is a boss and a
// checkpoint you can start from later. It runs on the Survival Rift's world (rifts.js), with w.rift.tower set. A floor pays
// the first time it is cleared; falling sends you home and keeps everything earned. Open it with U.
// pr.tower = { best }: the highest floor cleared.
const TOWER = { base: 5, perFloors: 2, maxMon: 12, hpStep: 0.15, atkStep: 0.08, boss: 5, bossHp: 6, bossScale: 1.8, gap: 1800, heal: 0.3, spawnMs: 260, tint: '#4a2a90', col: '#c8a0ff', seasonPts: 5, pill: { x: 6, y: VH - 94, w: 74, h: 14 } };
const towerOf = pr => pr.tower || (pr.tower = { best: 0 });
const towerZone = f => Math.min(ZONES.length - 1, Math.floor((f - 1) / 8));
const towerRank = f => Math.min(9, Math.floor((f - 1) / 4));
const towerBoss = f => f % TOWER.boss === 0;
const towerCheckpoint = pr => Math.floor(towerOf(pr).best / TOWER.boss) * TOWER.boss + 1;
function towerMenu() { return { type: 'tower', cur: 0, scroll: 0 }; }
function towerRows(pr) {
  const best = towerOf(pr).best, cp = towerCheckpoint(pr), rows = [{ floor: 1, icon: ITEM2_BASE + 1026, name: 'Enter at Floor 1', sub: 'Clear every monster to climb · every fifth floor is a boss', right: 'GO', rightCol: '#8fffb0' }];
  if (cp > 1) rows.unshift({ floor: cp, icon: ITEM2_BASE + 1042, name: `Enter at Floor ${cp}`, sub: `Your checkpoint · your best is Floor ${best}`, right: 'GO', rightCol: '#ffd27a' });
  return rows;
}
function updateTowerMenu(game, m) {
  const rows = towerRows(game.profile), nav = panelNav(m, rows.length, 0);
  if (nav.back || hit('KeyU')) { game.closeMenu(); return; }
  if (nav.ok && rows[m.cur]) { game.closeMenu(); enterTower(game, rows[m.cur].floor); }
}
function drawTowerMenu(game, m, now) {
  const best = towerOf(game.profile).best;
  panelMenu(m, { title: `ABYSS TOWER · BEST FLOOR ${best}`, rows: towerRows(game.profile), empty: '', keys: 'Arrows choose · Enter climb · Esc close' }, now);
}
function enterTower(game, floor) {
  const outside = game.world, p = outside.player, from = { x: p.x, y: p.y }, z = towerZone(floor), R = REGIONS.find(r => r.zone === z && r.map !== 'z3m') || REGIONS.find(r => r.zone >= 0), M = regMap(R), w = mapWorld(R.map);
  w.rift = { tower: true, floor, kills: 0, left: 0, spawnT: 400, gap: 0, zone: z, t: 1 };
  w.name = 'Abyss Tower'; w.bg = tintCanvas(w.bg, TOWER.tint);
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)), [sx, sy] = M.spawn;
  outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = from;
  w.onKill = m => { onMonsterKill(game, w, m); w.rift.kills++; };
  w.onPlayerDown = () => { game.toast(`The tower throws you out · you reached Floor ${w.rift.floor}`, '#c8a0ff'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w;
  towerFloor(game, w);
}
function towerFloor(game, w) {
  const Rf = w.rift, f = Rf.floor; Rf.left = towerBoss(f) ? 1 : Math.min(TOWER.maxMon, TOWER.base + Math.floor(f / TOWER.perFloors)); Rf.spawnT = 500; Rf.gap = 0;
  game.toast(towerBoss(f) ? `FLOOR ${f} · BOSS` : `FLOOR ${f}`, TOWER.col);
}
function towerSpawn(w) {
  const p = w.player, Rf = w.rift, f = Rf.floor, Z = ZONES[Rf.zone], M = w.map, boss = towerBoss(f);
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, d = rand(80, 150), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7;
    if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const pool = Z.mobs.filter(id => D.monsters[id]), sp = boss ? pool.slice().sort((a2, b) => SPECIES[b].hp - SPECIES[a2].hp)[0] : pick(pool), m = makeMonster(sp, towerRank(f), x, y), hp = 1 + f * TOWER.hpStep;
    m.maxHp = m.hp = Math.round(m.maxHp * hp * (boss ? TOWER.bossHp : 1)); m.atk *= 1 + f * TOWER.atkStep;
    m.home = { x, y }; m.dir = dirTo(p.x - x, p.y - y); m.aggro = true;
    if (boss) Object.assign(m, { boss: true, scale: TOWER.bossScale, heavy: true, label: `Warden of Floor ${f}`, shiny: true }), giveWildKit(m);
    w.actors.push(m);
    for (let i = 0; i < 8; i++) w.particles.push({ x, y: y - 10, vx: rand(-40, 40), vy: rand(-60, -10), t: 0, life: 380, col: i % 2 ? TOWER.col : '#302014', size: 2, puff: true });
    return true;
  }
  return false;
}
// a floor's pay, the first time it is cleared
function towerCleared(game, w) {
  const pr = game.profile, T2 = towerOf(pr), f = w.rift.floor, Z = ZONES[w.rift.zone], p = w.player;
  for (const d of w.drops) if (d.kind === 'card' || d.kind === 'gear' || d.kind === 'goods') game.pickup(d);
  w.drops = [];
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * TOWER.heal); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * TOWER.heal);
  if (f > T2.best) {
    T2.best = f; const coins = 1 + Math.floor(f / TOWER.boss); pr.coins = (pr.coins || 0) + coins; seasonGain(game, TOWER.seasonPts);
    if (towerBoss(f)) { game.pickup({ kind: 'card', item: makeCard(pick(Z.mobs.filter(id => D.monsters[id])), Math.min(9, towerRank(f) + 1)) }); game.toast(`FLOOR ${f} CLEARED · new best · +${coins} coins and a card`, '#ffd23f'); }
    else game.toast(`Floor ${f} cleared · new best · +${coins} coin${coins > 1 ? 's' : ''}`, TOWER.col);
    game.save();
  }
  w.rings.push({ x: p.x, y: p.y, r: 40, t: 0, col: TOWER.col }, { x: p.x, y: p.y, r: 24, t: -120, col: '#ffffff' });
}
function updateTower(game, w, dt) {
  const Rf = w.rift;
  if (Rf.failed) return;
  if (Rf.gap > 0) {
    Rf.gap -= dt;
    if (Rf.gap <= 0) { Rf.floor++; const z = towerZone(Rf.floor); Rf.zone = z; towerFloor(game, w); }
    return;
  }
  if (Rf.left > 0 && (Rf.spawnT -= dt) <= 0) { Rf.spawnT = TOWER.spawnMs; if (towerSpawn(w)) Rf.left--; return; }
  if (Rf.left <= 0 && !w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead)) { towerCleared(game, w); Rf.gap = TOWER.gap; }
}
function drawTowerOverlay(w, now) {
  const Rf = w.rift, alive = Rf.left + w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length, C = TOWER.col;
  ctx.fillStyle = 'rgba(30,20,13,0.75)'; rrect(ctx, VW / 2 - 70, 8, 140, 34, 8); ctx.fill();
  ctx.strokeStyle = C; ctx.lineWidth = 1; rrect(ctx, VW / 2 - 69.5, 8.5, 139, 33, 8); ctx.stroke();
  text('ABYSS TOWER', VW / 2, 16, '#e0d0ff', 7);
  text(`FLOOR ${Rf.floor}`, VW / 2, 29, towerBoss(Rf.floor) ? '#ffd25a' : '#ffffff', 13);
  text(Rf.gap > 0 ? 'cleared!' : `${alive} left`, VW / 2 + 64, 36, '#d8c8ff', 6.5, 'right');
}
function drawTowerPill(game, now) {
  const P = TOWER.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, TOWER.col, `U: Tower ${towerOf(pr).best}`, '#e0d0ff');   // (hud.js)
}

;
// ==== js/collection.js ====
'use strict';
// CARD SETS: own one card of every monster from a zone, at any rank, and that zone's set is complete for good, with a
// lasting bonus to your stats. Cards in Storage count, and discarding one later takes nothing back. Open it with O.
// pr.sets = { zone: true }.
const SETS = {
  bonus: [{ name: 'Fields Set', hp: 0.05, text: '+5% max HP' }, { name: 'Grove Set', atk: 0.05, text: '+5% ATK' }, { name: 'Depths Set', crit: 5, text: '+5% crit' }, { name: 'Abyss Set', hp: 0.08, atk: 0.08, text: '+8% max HP and ATK' }],
  every: 120, pill: { x: 6, y: VH - 110, w: 74, h: 14 }, col: '#9fd8ff',
};
const setMobs = z => ZONES[z].mobs.filter(id => D.monsters[id]);
function setOwned(pr) { return new Set([...(pr.cards || []), ...((pr.storage || {}).cards || [])].map(c => c.sp)); }
const setsDone = pr => SETS.bonus.filter((_, z) => pr.sets && pr.sets[z]).length;
function collectionStats(pr, st) {
  SETS.bonus.forEach((B, z) => {
    if (!pr.sets || !pr.sets[z]) return;
    if (B.hp) st.hp = Math.round(st.hp * (1 + B.hp));
    if (B.atk) st.atk = Math.round(st.atk * (1 + B.atk) * 10) / 10;
    if (B.crit) st.crit = (st.crit || 0) + B.crit;
  });
}
// checked every couple of seconds (daily.js)
function collectionTick(game) {
  game.setT = (game.setT || 0) + 1; if (game.setT < SETS.every) return; game.setT = 0;
  const pr = game.profile, own = setOwned(pr); pr.sets = pr.sets || {};
  SETS.bonus.forEach((B, z) => {
    if (pr.sets[z] || !setMobs(z).every(id => own.has(id))) return;
    pr.sets[z] = true; game.refreshPlayer(); game.toast(`CARD SET COMPLETE: ${B.name} · ${B.text}, for good!`, '#ffd25a'); game.save();
  });
}
function setsMenu() { return { type: 'sets', cur: 0, scroll: 0 }; }
function setRows(pr) {
  const own = setOwned(pr);
  return SETS.bonus.map((B, z) => {
    const mobs = setMobs(z), miss = mobs.filter(id => !own.has(id)), done = pr.sets && pr.sets[z];
    return { icon: ITEM2_BASE + 1041, name: `${B.name} · ${B.text}`, sub: done ? `Complete · ${ZONES[z].name}` : `Missing: ${miss.slice(0, 4).map(id => SPECIES[id].name).join(', ')}${miss.length > 4 ? ` +${miss.length - 4} more` : ''}`, right: done ? 'DONE' : `${mobs.length - miss.length}/${mobs.length}`, rightCol: done ? '#8fffb0' : '#ffd27a' };
  });
}
function updateSets(game, m) { const nav = panelNav(m, SETS.bonus.length, 0); if (nav.back || nav.ok || hit('KeyO')) game.closeMenu(); }
function drawSets(game, m, now) {
  panelMenu(m, { title: `CARD SETS · ${setsDone(game.profile)} OF ${SETS.bonus.length}`, rows: setRows(game.profile), empty: '', keys: 'One card of every monster in a zone, at any rank · Esc close' }, now);
}
function drawSetsPill(game, now) {
  const P = SETS.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, SETS.col, `O: Sets ${setsDone(pr)}/${SETS.bonus.length}`, '#d8f0ff');   // (hud.js)
}

;
// ==== js/sites.js ====
'use strict';
// SITES: small scenes scattered through every area of the Wilds, so there is always something ahead to walk to. They are
// built from the game's own art and placed from the world seed, so the same hero finds them in the same spots. A site is
// one of three kinds: a CACHE holds a chest, a CAMP holds a pack of monsters and a leader with a chest once they fall, and
// a RUIN is only there to look at. A cache or camp comes back each real day (pr.sites[key] = the day it was done).
// Items are as in landmarks.js: [bank, frame, x, y], in tiles from the piece's top-left, at the sprite's bottom centre.
const SITES = {
  perArea: 3, tries: 6, chestAt: [5, 4], campR: 320, packs: [4, 6], leaderHp: 3, leaderScale: 1.25, respawnDist: 2600, seasonPts: 10, weights: { cache: 0.4, camp: 0.4 },
  pieces: [
    [{ name: 'Abandoned Camp', w: 10, h: 6, items: [[5, 0, 2.5, 4], [59, 0, 7.5, 5], [42, 0, 8, 2.5]] }, { name: 'Old Ruin', w: 10, h: 6, items: [[68, 2, 2, 3], [68, 1, 8, 3], [75, 0, 2, 6]] }, { name: 'Wayside Shrine', w: 10, h: 6, items: [[60, 0, 2, 5.5], [60, 0, 8, 5.5], [55, 11, 8, 2.5]] }],
    [{ name: 'Spirit Stones', w: 10, h: 6, items: [[201, 0, 2, 5.5], [201, 1, 5, 2.5], [201, 0, 8, 5.5]] }, { name: 'Forgotten Tomb', w: 10, h: 6, items: [[298, 0, 2, 3], [298, 0, 8, 3], [285, 0, 2, 6]] }, { name: 'Dead Hollow', w: 10, h: 6, items: [[248, 1, 2, 5], [60, 0, 8, 3.5], [60, 0, 8, 6]] }],
    [{ name: 'Slag Heap', w: 10, h: 6, items: [[293, 0, 2, 5.5], [293, 1, 8, 5.5], [272, 4, 5, 2.5]] }, { name: 'Bone Field', w: 10, h: 6, items: [[247, 4, 2, 3], [247, 5, 8, 3], [29, 0, 2, 6]] }, { name: 'Broken Hall', w: 10, h: 6, items: [[33, 2, 2, 3], [33, 6, 8, 3], [29, 1, 8, 6]] }],
    [{ name: 'Frost Shrine', w: 10, h: 6, items: [[264, 0, 2, 4], [264, 7, 5, 2], [264, 0, 8, 4]] }, { name: 'Snowed-in Hut', w: 10, h: 6, items: [[41, 1, 3, 3.5], [42, 1, 8, 5.5], [40, 1, 1, 6]] }, { name: 'Ice Ruin', w: 10, h: 6, items: [[265, 1, 5, 2.5], [264, 15, 2, 6], [264, 15, 8, 6]] }],
  ],
};
const SITE_PLAN = {};
const sitePieces = z => SITES.pieces[z] || (z === 4 ? SITES.pieces[2].slice(1) : null);
function planSites(w) {
  const r = seededRng((WORLD_SEED ^ 0x517E) >>> 0), out = [];
  REGIONS.forEach((R, ri) => {
    if (R.zone == null || R.zone < 0 || R.town || isGoddessTown(R)) return;
    // (the Sunscorch Desert has no pieces of its own: its rooms take the bone field and the broken hall)
    const taken = [], P = sitePieces(R.zone); if (!P) return;
    // (an area with rooms off its road, worldgen.js POCKETS: each camp, cache and ruin room gets its piece, in the middle of the room;
    // the room takes the piece's name for its banner, world.js pocketBanner)
    const M = regMap(R);
    if (M && M.pockets && M.pockets.length) {
      M.pockets.forEach((q, n) => {
        if (q.kind === 'den') return;
        const i = Math.floor(r() * P.length), L = P[i];
        const at = [R.ox + q.x0 + Math.floor((q.x1 - q.x0 + 1 - L.w) / 2), R.oy + q.y0 + Math.floor((q.y1 - q.y0 + 1 - L.h) / 2)];
        q.name = L.name; out.push({ key: `${ri}:${n}`, ri, i, at, kind: q.kind });
      });
      return;
    }
    for (let n = 0; n < SITES.perArea; n++) {
      const i = Math.floor(r() * P.length), L = P[i], q = r(), kind = q < SITES.weights.cache ? 'cache' : q < SITES.weights.cache + SITES.weights.camp ? 'camp' : 'ruin';
      for (let t = 0; t < SITES.tries; t++) {
        const at = landmarkSpot(w, R, L, r); if (!at) break;
        if (taken.some(a => Math.abs(a[0] - at[0]) < L.w + 2 && Math.abs(a[1] - at[1]) < L.h + 2)) continue;
        taken.push(at); out.push({ key: `${ri}:${n}`, ri, i, at, kind }); break;
      }
    }
  });
  return out;
}
function placeSites(w) {
  const plan = SITE_PLAN[WORLD_SEED] || (SITE_PLAN[WORLD_SEED] = typeof lmSearch === 'function' ? lmSearch(() => planSites(w)) : planSites(w)), pr = window.GAME && GAME.profile, today = dayNo(), done = (pr && pr.sites) || {};
  w.sites = [];
  // (2026-12-03, lag report HF5FUT: each of the ~130 pieces used to look through all ~36,000 objects of the Wilds for the ones making
  // way for it, ~150 ms in all on a PC. Now the ground of every piece is known first, each object is checked only against the pieces
  // near it (columns of SITE_BIN px), and the result is the same as placing the pieces one by one (landmarkPlace): an object that was
  // there before makes way if any piece covers it; one a piece put in makes way only for a piece placed after it; the rest keep
  // their order)
  const rects = plan.map(S => { const R = REGIONS[S.ri]; return lmRect(S.at[0], S.at[1], sitePieces(R.zone)[S.i]); });
  const bins = new Map();
  rects.forEach((r, k) => { for (let b = Math.floor(r[0] / SITE_BIN); b <= Math.floor(r[2] / SITE_BIN); b++) { if (!bins.has(b)) bins.set(b, []); bins.get(b).push(k); } });
  const goneFrom = (o, from) => { const ks = bins.get(Math.floor(o.x / SITE_BIN)); if (!ks) return false; for (const k of ks) if (k >= from && lmGone(o, rects[k])) return true; return false; };
  w.objects = w.objects.filter(o => !goneFrom(o, 0));
  const putBy = new Map();
  plan.forEach((S, k) => {
    const R = REGIONS[S.ri], L = sitePieces(R.zone)[S.i], [rx, ry] = S.at, cx = (rx + SITES.chestAt[0]) * T, cy = (ry + SITES.chestAt[1]) * T;
    const n0 = w.objects.length;
    landmarkAdd(w, R, rx, ry, L, R.zone, true);
    for (let i = n0; i < w.objects.length; i++) putBy.set(w.objects[i], k);
    if (done[S.key] === today || S.kind === 'ruin') return;
    if (S.kind === 'cache') siteChest(w, S.key, cx, cy, false);
    else w.sites.push({ key: S.key, R, x: cx, y: cy, up: false, name: L.name });
  });
  w.objects = w.objects.filter(o => !putBy.has(o) || !goneFrom(o, putBy.get(o) + 1));
  w._grid = null;
}
const SITE_BIN = 1024;
function siteChest(w, key, x, y, lit) {
  const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]); if (!o) return;
  Object.assign(o, { siteKey: key, campChest: lit }); w.objects.push(o); w._grid = null;
}
function siteDone(game, key) { const pr = game.profile; pr.sites = pr.sites || {}; pr.sites[key] = dayNo(); game.save(); }
// a chest of ours was opened (rifts.js chestOpened)
const siteChestOpened = (game, o) => { if (o.siteKey) siteDone(game, o.siteKey); };
function campSpawn(w, C) {
  const Z = ZONES[C.R.zone], pool = Z.mobs.filter(id => D.monsters[id]), sp = pool[(C.R.ox + C.R.oy * 3 + C.key.length) % pool.length], rank = areaRank(C.R), n = randi(SITES.packs[0], SITES.packs[1]);
  C.up = true;
  for (let i = 0; i <= n; i++) {
    const at = findOpen(w, C.x + rand(-44, 44), C.y + rand(-26, 26)), lead = i === n, m = makeMonster(lead ? pool[(C.key.length + 3) % pool.length] : sp, Math.min(9, rank + (lead ? 1 : 0)), at.x, at.y);
    Object.assign(m, { region: C.R.zone, area: 'site', camp: C.key, home: { x: at.x, y: at.y }, dir: randi(0, 3) });
    if (lead) { m.maxHp = m.hp = Math.round(m.maxHp * SITES.leaderHp); m.scale = (m.scale || 1) * SITES.leaderScale; m.heavy = true; m.label = 'Camp Leader'; }
    w.actors.push(m);
  }
}
// each world frame (daily.js): a camp wakes as you come near, and its chest appears when the last of it falls
function siteTick(game, w) {
  const p = w.player; if (!w.sites || !p || w.interior) return;
  for (const C of w.sites) {
    if (C.gone) continue;
    const d = Math.hypot(C.x - p.x, C.y - p.y);
    if (!C.up) { if (d < SITES.campR) campSpawn(w, C); continue; }
    if (w.actors.some(a => a.camp === C.key && !a.dead && !a.remove)) continue;
    if (d > SITES.respawnDist) { C.up = false; continue; }
    C.gone = true; siteChest(w, C.key, C.x, C.y, true); seasonGain(game, SITES.seasonPts);
    w.rings.push({ x: C.x, y: C.y, r: 40, t: 0, col: '#ffd25a' }, { x: C.x, y: C.y, r: 24, t: -120, col: '#ffffff' });
    game.toast(`${C.name} cleared! A chest is waiting`, '#ffd25a');
  }
}

;
// ==== js/animals.js ====
'use strict';
// ANIMALS: herds that graze and wander through the Wilds, and a few at the Hearthvale farm, so the land feels lived in.
// They trot out of your way, and nothing fights them until you lead one. Press Enter beside a wild one to lead it: it follows you, enemies hunt it for as long as you lead it, you can't teleport with it, and the
// butcher's cottage beside the farm turns the ones you bring into meat (cow 6, pig 4, sheep and llama 3, chicken 1). "LPC style farm animals" by Daniel Eddeland
// (daneeklu, OpenGameArt, CC-BY 3.0, assets/animals-LICENSE.txt). Each sheet is 4 × 4 cells, rows facing up, left, down, right.
const ANIMALS = {
  kinds: { chicken: { cell: 32, foot: [27, 29, 28, 29], spd: 26, scale: 0.5, space: 11 }, cow: { cell: 128, foot: [112, 89, 104, 89], spd: 16, scale: 0.7, space: 27 }, llama: { cell: 128, foot: [94, 92, 93, 92], spd: 22, scale: 0.55, space: 19 }, pig: { cell: 128, foot: [91, 84, 92, 84], spd: 20, scale: 0.6, space: 19 }, sheep: { cell: 128, foot: [89, 82, 89, 82], spd: 20, scale: 0.6, space: 19 } },
  zones: [['cow', 'sheep', 'pig', 'chicken'], ['sheep', 'pig', 'chicken'], ['llama'], ['sheep', 'llama']],
  farm: [['cow', 1], ['sheep', 2], ['pig', 1], ['chicken', 4]],
  herds: [2, 3], size: [3, 5], leash: 90, flee: 46, span: 1, drop: 3, every: 1000, walkMs: 170, eatMs: 260, row: [0, 3, 2, 1], lead: { max: 3, reach: 44, gap: 26, snap: 340, speed: 1.35, start: 10, stride: 3, turn: 1.4, aggro: 420, life: { cow: 0.8, pig: 0.5, sheep: 0.5, llama: 0.5, chicken: 0.25 } }, meat: { cow: 6, pig: 4, sheep: 3, llama: 3, chicken: 1 }, butcher: { src: 'assets/butcher.png', w: 46, h: 50, foot: 47, reach: 56, dx: 56, shakeMs: 500 }, part: 34, farmGap: 62, farmUp: 62, farmLeash: 34, plot: [30, 26],
};
const animalSrc = (k, a) => `assets/animals/${k}_${a}.png`;
function addAnimal(w, k, x, y, home, leash) { w.animals.push({ k, x, y, dir: randi(0, 3), act: 'eat', t: rand(0, 3000), left: rand(800, 3000), home: home || { x, y }, leash: leash || ANIMALS.leash }); }
function herdAt(w, R) {
  const kinds = ANIMALS.zones[R.zone]; if (!kinds) return;
  for (let h = 0, n = randi(ANIMALS.herds[0], ANIMALS.herds[1]); h < n; h++) for (let t = 0; t < 40; t++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T; if (!mapReach(w.map, x, y) || w.blocked(x, y)) continue;
    const k = pick(kinds), home = { x, y };
    for (let i = 0, m = randi(ANIMALS.size[0], ANIMALS.size[1]), gap = ANIMALS.kinds[k].space * 2.4; i < m; i++) { const at = findOpen(w, x + (i % 3 - 1) * gap + rand(-5, 5), y + (Math.floor(i / 3) - 0.5) * gap * 0.8 + rand(-4, 4)); addAnimal(w, k, at.x, at.y, home); }
    break;
  }
}
function animalsInit(w) {
  w.animals = []; w.herded = {}; w.animalT = 0;
  const plots = farmPlots().filter(c => c.town == null), cx = plots.reduce((s, c) => s + c.x, 0) / plots.length, top = Math.min(...plots.map(c => c.y)), kinds = ANIMALS.farm.flatMap(([k, n]) => Array(n).fill(k));
  kinds.forEach((k, i) => { const at = findOpen(w, cx + (i - (kinds.length - 1) / 2) * ANIMALS.farmGap, top - ANIMALS.farmUp + (i % 2) * 14); addAnimal(w, k, at.x, at.y, { x: at.x, y: at.y }, ANIMALS.farmLeash); const A = w.animals[w.animals.length - 1]; A.farm = true; A.yardKey = `f${i}`; });
  butchersOf(w);
}
// every town's butcher (2026-12-05): Hearthvale's cottage door (worldgen.js VILLAGE.butcher) and each outpost's (world.js OUTPOSTS[i].butcher).
// w.butcher is the one you stand at (nearButcher), Hearthvale's until then. Made once a world, the first time anyone asks (butcher.js
// asks as the world is built, to put each butcher at his door).
function butchersOf(w) {
  if (w.butchers) return w.butchers;
  const at = findOpen(w, TOWN_OX + VILLAGE.butcher[0] * T + 8, TOWN_OY + VILLAGE.butcher[1] * T + 8); w.butcher = { x: at.x, y: at.y, t: 0, town: null };
  w.butchers = [w.butcher];
  for (const O of OUTPOSTS) if (O.butcher) { const b = findOpen(w, O.butcher.x, O.butcher.y + 8); w.butchers.push({ x: b.x, y: b.y, t: 0, town: O.i }); }
  return w.butchers;
}
// farm plots are for crops: animals walk round them
const animalOnPlot = (x, y) => inTown(x) && farmPlots().some(c => Math.abs(c.x - x) < ANIMALS.plot[0] && Math.abs(c.y - y) < ANIMALS.plot[1]);
// animals keep their distance: anyone too close steps aside and turns away
function animalSpace(w, A, dt) {
  const K = ANIMALS.kinds[A.k];
  for (const B of w.animals) {
    if (B === A) continue;
    const gap = K.space + ANIMALS.kinds[B.k].space, dx = A.x - B.x, dy = (A.y - B.y) * 1.3; if (Math.abs(dx) > gap || Math.abs(dy) > gap) continue;
    const d = Math.hypot(dx, dy) || 1; if (d >= gap) continue;
    const s = ANIMALS.part * dt / 1000, ux = dx ? dx / d : (A.home.x % 2 ? 1 : -1), uy = dy / d, nx = A.x + ux * s, ny = A.y + uy * s;
    if (!w.blocked(nx, ny) && mapReach(w.map, nx, ny) && !animalOnPlot(nx, ny)) { A.x = nx; A.y = ny; }
    if (A.act === 'walk') { A.dir = dirTo(dx, dy); }
  }
}
const animalLeads = w => (w.animals || []).filter(A => A.lead);
// a led animal stands in the fight through a hidden body on the hero's side: monsters hit that with their ordinary attacks, it
// keeps to the animal (animalBodyTick, from updateActor), and its HP is drawn on the animal. A share of the hero's own HP, so it lasts at any level.
function animalBody(w, A) {
  const p = w.player, old = A.body; if (old && !old.remove && !old.dead && w.actors.includes(old)) { old.owner = p; return old; }
  const b = makeMonster('002', 0, A.x, A.y), max = A.maxHp || Math.max(30, Math.round(p.maxHp * ANIMALS.lead.life[A.k]));
  Object.assign(b, { animalBody: A, ally: true, owner: p, team: p.team, slot: -1, def: 0, atk: 0, spell: null }); b.maxHp = max; b.hp = A.hp ?? max;
  A.maxHp = max; A.hp = b.hp; A.body = b; w.actors.push(b); return b;
}
function animalBodyTick(w, b) {
  const A = b.animalBody; b.x = A.x; b.y = A.y; b.z = b.vz = b.vx = b.vy = 0; b.state = 'free'; A.hp = Math.max(0, b.hp);
  if (b.hp <= 0 && !b.dead) kill(w, b);
}
function animalFree(A) { if (A.body) A.body.remove = true; A.body = null; A.hp = A.maxHp = null; }
function animalLost(w, A) {
  A.body = null; w.animals = w.animals.filter(q => q !== A); w.rings.push({ x: A.x, y: A.y, r: 24, t: 0, col: '#ff8a8a' });
  if (window.GAME) GAME.toast(`Your ${A.k} was killed!`, '#ff8a8a');
}
// the nearest led animal in a monster's reach: it goes for that before anything else
function animalPrey(w, m) {
  let best = null, bd = ANIMALS.lead.aggro; for (const b of w.prey || []) { if (b.dead) continue; const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
// no teleporting while you lead an animal: they have to be walked home
function leadingBlocks(game) {
  if (!(game.ledAnimals || []).length) return false;
  game.toast('You can\'t teleport while leading animals. Walk them, or let them go', '#ff8a8a'); return true;
}
// the butcher you stand beside, of all the towns' (w.butchers): it becomes w.butcher, so butcherUse and the prompt use that one
const nearButcher = w => {
  const p = w.player; if (!p) return false;
  for (const B of w.butchers || (w.butcher ? [w.butcher] : [])) if (Math.hypot(p.x - B.x, p.y - B.y) < ANIMALS.butcher.reach) { w.butcher = B; return true; }
  return false;
};
// Enter beside a wild animal: it follows you, or stops following
function animalLead(game, w) {
  const A = w.animalNear; if (!A) return false;
  if (A.lead) { A.lead = false; animalFree(A); A.home = { x: A.x, y: A.y }; game.toast(`The ${A.k} wanders off`, '#c9c1a8'); return true; }
  if (animalLeads(w).length >= ANIMALS.lead.max) { game.toast(`You can lead ${ANIMALS.lead.max} animals at a time`, '#ff8a8a'); return true; }
  A.lead = true; game.toast(`The ${A.k} follows you. Bring it to the butcher in any town`, '#ffd27a'); return true;
}
// the butcher (home.js homeInteract): everything you are leading becomes meat
function butcherUse(game, w) {
  const L = animalLeads(w), B = w.butcher; if (!L.length) { game.toast('Butcher: lead a wild animal here first (Enter beside one)', '#c9c1a8'); return; }
  let n = 0; for (const A of L) n += ANIMALS.meat[A.k];
  addItem(game.profile, 'meat', n); L.forEach(animalFree); w.animals = w.animals.filter(A => !A.lead); game.ledAnimals = []; B.t = ANIMALS.butcher.shakeMs;
  w.rings.push({ x: B.x, y: B.y, r: 26, t: 0, col: '#ffd27a' });
  craftButcher(game.profile, L.length); game.toast(`The butcher gives you ${n} Raw Meat, ${L.length} Thin Leather and ${L.length} Huge Bone`, '#ffd27a'); game.save();
}
function animalFollow(w, A, dt, i) {
  const L = ANIMALS.lead, K = ANIMALS.kinds[A.k], p = w.player, dx = p.x - A.x, dy = p.y - A.y, d = Math.hypot(dx, dy) || 1, stay = L.gap + K.space + i * L.gap;
  if (d > L.snap) { const at = findOpen(w, p.x - DV[p.dir][0] * stay, p.y - DV[p.dir][1] * stay); A.x = at.x; A.y = at.y; return; }
  if (d <= stay + 0.5) A.pacing = false; else if (d > stay + L.start) A.pacing = true;   // it stops close by and sets off again a little later, so it doesn't twitch
  if (!A.pacing) { A.act = 'idle'; return; }
  const v = Math.max(K.spd, speedOf(p) * L.speed), step = Math.min(v * dt / 1000, d - stay), nx = A.x + dx / d * step, ny = A.y + dy / d * step, goX = !w.blocked(nx, A.y), goY = !w.blocked(A.x, ny);
  A.act = 'walk'; A.t += dt * clamp(v / K.spd, 1, L.stride);   // its legs keep up with its speed, or it slides
  const ax = Math.abs(dx), ay = Math.abs(dy), sideways = A.dir === 1 || A.dir === 3; if ((ax > ay) === sideways || Math.max(ax, ay) > Math.min(ax, ay) * L.turn) A.dir = dirTo(dx, dy);   // (no flickering between facings on a diagonal)
  if (goX || !goY) A.x = nx; if (goY || !goX) A.y = ny;   // round what's in the way; if it's boxed in it pushes through
}
// what an animal runs from besides you: a monster on the hunt or swinging close by, or a hit landing near it in the last moment
const ANIMAL_FEAR = { mon: 80, fray: 100, frayMs: 1600 };
function animalDanger(w, A) {
  const now = performance.now(); let best = null, bd = 1e9;
  if (w.fray) { w.fray = w.fray.filter(f => now - f.t < ANIMAL_FEAR.frayMs); for (const f of w.fray) { const d = Math.hypot(f.x - A.x, f.y - A.y); if (d < ANIMAL_FEAR.fray && d < bd) { bd = d; best = f; } } }
  for (const m of w.actors) { if (m.kind !== 'monster' || m.dead || m.ally || !(m.chasing || m.state === 'attack')) continue; const d = Math.hypot(m.x - A.x, m.y - A.y); if (d < ANIMAL_FEAR.mon && d < bd) { bd = d; best = m; } }
  return best;
}
function animalStep(w, A, dt) {
  const K = ANIMALS.kinds[A.k], p = w.player, d = Math.hypot(A.x - p.x, A.y - p.y), danger = animalDanger(w, A), scared = (d < ANIMALS.flee && A !== w.animalNear) || !!danger;
  A.t += dt; A.left -= dt;
  if (danger) { if (!A.bolt) { A.bolt = true; A.t = 0; } A.act = 'walk'; A.left = 900; A.dir = dirTo(A.x - danger.x, A.y - danger.y); }   // monsters fighting or hunting close by: it bolts the other way
  else if (scared) { A.bolt = false; A.act = 'walk'; A.left = 500; const dx = A.x - p.x, dy = A.y - p.y; A.dir = dirTo(dx, dy); }
  else A.bolt = false;
  if (!danger && !scared && A.left <= 0) {
    A.act = A.act === 'walk' ? (Math.random() < 0.7 ? 'eat' : 'idle') : 'walk'; A.left = A.act === 'walk' ? rand(800, 2400) : rand(1500, 5000);
    if (A.act === 'walk') { const hx = A.home.x - A.x, hy = A.home.y - A.y; A.dir = Math.hypot(hx, hy) > A.leash ? dirTo(hx, hy) : randi(0, 3); }
  }
  animalSpace(w, A, dt);
  if (A.act !== 'walk') return;
  const [dx, dy] = DV[A.dir], s = K.spd * (danger ? 2.8 : scared ? 2.4 : 1) * dt / 1000, nx = A.x + dx * s, ny = A.y + dy * s;
  if (w.blocked(nx, ny) || !mapReach(w.map, nx, ny) || animalOnPlot(nx, ny)) { A.dir = (A.dir + 2) % 4; return; }
  A.x = nx; A.y = ny;
}
// each world frame (daily.js): herds appear around you and are dropped far behind
function animalsTick(game, w) {
  if (w.interior || !w.player) return;
  const now = performance.now(), dt = Math.min(50, now - (w.animalAt || now)); w.animalAt = now;
  if (!w.animals) animalsInit(w);
  const p = w.player;
  if ((w.animalT -= dt) <= 0) {
    w.animalT = ANIMALS.every; const here = regionIndexAt(p.x);
    for (let i = here - ANIMALS.span; i <= here + ANIMALS.span; i++) { const R = REGIONS[i]; if (R && R.zone >= 0 && !w.herded[i]) { w.herded[i] = true; herdAt(w, R); } }
    for (const i in w.herded) if (Math.abs(i - here) > ANIMALS.drop) { delete w.herded[i]; const R = REGIONS[i]; w.animals = w.animals.filter(A => A.lead || !(A.x >= R.ox * T && A.x < (R.ox + R.w) * T)); }
  }
  let near = null, nd = ANIMALS.lead.reach, led = 0; w.prey = [];
  for (const A of w.animals) {
    if (A.lead) { animalFollow(w, A, dt, led++); w.prey.push(animalBody(w, A)); }
    else if (Math.abs(A.x - p.x) < 420) animalStep(w, A, dt);
    const d = Math.hypot(A.x - p.x, A.y - p.y); if (!A.farm && d < nd) { nd = d; near = A; }
  }
  w.animalNear = near; game.ledAnimals = animalLeads(w).map(A => A.k); yardTick(game, w);
  for (const B of w.butchers || []) if (B.t > 0) B.t -= dt;
}
function drawAnimal(A) {
  const K = ANIMALS.kinds[A.k], moving = A.act === 'walk', im = img(animalSrc(A.k, moving ? 'walk' : 'eat')); if (!im || !im.complete || !im.naturalWidth) return;
  const c = K.cell, fr = A.act === 'idle' ? 0 : Math.floor(A.t / (moving ? ANIMALS.walkMs : ANIMALS.eatMs)) % 4, row = ANIMALS.row[A.dir], sm = ctx.imageSmoothingEnabled;
  const q = K.scale, sz = c * q;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(A.x, A.y, c === 32 ? 5 : 11 * q / 0.6, c === 32 ? 2 : 4 * q / 0.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, fr * c, row * c, c, c, Math.round(A.x - sz / 2), Math.round(A.y - K.foot[row] * q), sz, sz); ctx.imageSmoothingEnabled = sm;
  if (A.lead && A.maxHp) { const bw = 22, bx = Math.round(A.x - bw / 2), by = Math.round(A.y - K.foot[row] * q) - 4, k = Math.max(0, A.hp / A.maxHp); ctx.fillStyle = '#000000'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4); ctx.fillStyle = '#3a1418'; ctx.fillRect(bx, by, bw, 2); ctx.fillStyle = k > 0.3 ? '#5ad08a' : '#ff5a4a'; ctx.fillRect(bx, by, bw * k, 2); }
}
// the butcher is a cottage on the map now (worldgen.js VILLAGE.butcher, butcherHouse in the other towns); only the prompt at its door is drawn here
function drawButcher(w, B, now) {
  if (!nearButcher(w) || w.butcher !== B) return;
  const n = animalLeads(w).length; text(n ? `Enter: trade in (${n} led)` : 'Enter: butcher', B.x, B.y - 14, '#ffe9a8', 7);
}
function drawAnimals(w, cam, vw, vh, items) {
  const now = performance.now();
  for (const B of w.butchers || []) if (B.x > cam.x - 60 && B.x < cam.x + vw + 60 && B.y > cam.y - 20 && B.y < cam.y + vh + 80) items.push({ y: B.y, draw: () => drawButcher(w, B, now) });
  for (const A of w.animals || []) {
    if (A.x < cam.x - 80 || A.x > cam.x + vw + 80 || A.y < cam.y - 40 || A.y > cam.y + vh + 100) continue;
    items.push({ y: A.y, draw: () => { drawAnimal(A); if (A.farm && window.GAME) drawYardMark(GAME.profile, A, A === w.yardNear); if (A === w.animalNear) text(A.lead ? 'Enter: let go' : 'Enter: lead', A.x, A.y - 34, '#ffe9a8', 7); } });
  }
}

;
// ==== js/nodes.js ====
'use strict';
// GATHERING: every area of the Wilds has a few herb patches and ore veins, in the same spots each visit, marked with a
// sparkle. Press Enter beside one: herbs give crops and now and then a rare seed, ore gives gold and now and then a coin.
// A spot is spent for the rest of the real day (pr.nodes[key] = the day it was gathered). The art is the game's own.
const NODES = {
  perArea: 5, reach: 30, seasonPts: 2, seedChance: 0.08, coinChance: 0.1, oreGold: [120, 90], herbN: [2, 3], crops: ['wheat', 'carrot', 'tomato', 'berry', 'lettuce', 'nectarine', 'pumpkin'], span: 1,
  art: [{ herb: [66, 0], ore: [2, 0] }, { herb: [43, 0], ore: [2, 0] }, { herb: [286, 2], ore: [293, 1] }, { herb: [45, 1], ore: [50, 1] }],
};
function nodesFor(w, ri) {
  const R = REGIONS[ri], r = seededRng((WORLD_SEED ^ (ri * 7919 + 0x90DE)) >>> 0), A = NODES.art[R.zone], out = [];
  for (let n = 0, t = 0; n < NODES.perArea && t < 300; t++) {
    const x = (R.ox + 2 + r() * (R.w - 4)) * T, y = (R.oy + 3 + r() * (R.h - 5)) * T, kind = n % 2 ? 'ore' : 'herb';
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y + 8) || inRiverAt(x, y)) continue;
    out.push({ key: `${ri}:${n}`, kind, zone: R.zone, x, y, art: A[kind] }); n++;
  }
  return out;
}
function nodesTick(game, w) {
  const p = w.player; if (w.interior || !p) return;
  w.nodeAreas = w.nodeAreas || {}; w.nodes = w.nodes || [];
  const here = regionIndexAt(p.x), day = dayNo(), done = game.profile.nodes || {};
  if (w.nodeHere !== here) {
    w.nodeHere = here;
    for (let i = here - NODES.span; i <= here + NODES.span; i++) if (REGIONS[i] && REGIONS[i].zone >= 0 && !w.nodeAreas[i]) { w.nodeAreas[i] = true; w.nodes.push(...nodesFor(w, i)); }
  }
  let near = null, nd = NODES.reach;
  for (const N of w.nodes) { if (done[N.key] === day) continue; const d = Math.hypot(N.x - p.x, N.y - p.y); if (d < nd) { nd = d; near = N; } }
  w.nodeNear = near;
}
function nodeGather(game, w) {
  const N = w.nodeNear; if (!N) return false;
  const pr = game.profile, p = w.player; pr.nodes = pr.nodes || {}; pr.nodes[N.key] = dayNo(); w.nodeNear = null;
  let msg;
  if (N.kind === 'herb') {
    const id = pick(NODES.crops), n = randi(NODES.herbN[0], NODES.herbN[1]); addItem(pr, id, n); msg = `+${n} ${ITEMS[id].name}${craftNode(pr, 'herb', N.zone)}`;
    if (Math.random() < NODES.seedChance) { addItem(pr, 'seed_moonflower', 1); msg += ' and a Moonflower Seed!'; }
  } else {
    const gold = NODES.oreGold[0] + N.zone * NODES.oreGold[1] + randi(0, 40); pr.gold = (pr.gold || 0) + gold; msg = `+${gold} G${craftNode(pr, 'ore', N.zone)}`;
    if (Math.random() < NODES.coinChance) { pr.coins = (pr.coins || 0) + 1; msg += ' and a coin!'; }
  }
  seasonGain(game, NODES.seasonPts);
  w.rings.push({ x: N.x, y: N.y, r: 18, t: 0, col: N.kind === 'herb' ? '#8fffb0' : '#ffd27a' });
  game.toast(`${N.kind === 'herb' ? 'Gathered' : 'Mined'} ${msg}`, N.kind === 'herb' ? '#8fffb0' : '#ffd27a'); game.save();
  return true;
}
function drawNode(N, near, now) {
  const r = objRec(pad3(N.art[0]), N.art[1]); if (!r) return;
  ctx.drawImage(img(D.objects.img), r[0], r[1], r[2], r[3], Math.round(N.x - r[2] / 2), Math.round(N.y - r[3] + 4), r[2], r[3]);
  gleam(N.x + 6, N.y - r[3] + 6 + Math.sin(now / 300 + N.x) * 2, 3, N.kind === 'herb' ? '#c8ffd8' : '#fff6c8', 0.9);
  if (near) text(N.kind === 'herb' ? 'Enter: gather' : 'Enter: mine', N.x, N.y - r[3] - 6, '#ffe9a8', 7);
}
function drawNodes(w, game, cam, vw, vh, items, now) {
  const done = (game.profile && game.profile.nodes) || {}, day = dayNo();
  for (const N of w.nodes || []) {
    if (done[N.key] === day || N.x < cam.x - 40 || N.x > cam.x + vw + 40 || N.y < cam.y - 20 || N.y > cam.y + vh + 60) continue;
    items.push({ y: N.y, draw: () => drawNode(N, N === w.nodeNear, now) });
  }
}

;
// ==== js/farmyard.js ====
'use strict';
// THE FARMYARD: the farm's animals work for their keep. Press Enter beside one to feed it a crop; half an in-game day later it has
// something for you (chicken: an egg, cow: milk, sheep: wool, pig: a truffle), and Enter collects it. Gold and Farm Levels build the
// yard up at the Farm Board, and each building stands on the farm once it's bought:
//   COOP   every chicken lays two eggs        SILO        every harvest gives one more crop
//   BARN   keeps animals you lead home        WATER MILL  waters Hearthvale's fields by itself
// pr.yard = { fed: { key: when (wellClock) }, built: { id: true }, kept: ['cow', …] }.
const YARD = {
  make: DAY.len / 2, reach: 32, feed: ['feed', 'wheat', 'carrot', 'lettuce', 'berry', 'tomato', 'nectarine', 'pumpkin'], xp: 4, barnCap: 4, barnReach: 60,
  goods: { chicken: 'egg', cow: 'milk', sheep: 'wool', pig: 'truffle' },
  builds: {
    coop: { name: 'Chicken Coop', icon: 47, gold: 1500, lv: 2, sprite: ['013', 6], at: [TOWN_OX + 50 * T, TOWN_OY + 28 * T], desc: 'Every chicken lays two eggs' },
    barn: { name: 'Barn', icon: 49, gold: 3000, lv: 3, sprite: ['013', 0], at: [TOWN_OX + 61 * T, TOWN_OY + 33 * T], desc: 'Lead up to 4 wild animals here to keep them' },
    silo: { name: 'Silo', icon: 0, gold: 4000, lv: 5, sprite: ['272', 0], at: [TOWN_OX + 55 * T, TOWN_OY + 28 * T], desc: 'Every harvest gives one more crop' },
    mill: { name: 'Water Mill', icon: 23, gold: 6000, lv: 6, sprite: ['296', 0], at: [TOWN_OX + 51 * T, TOWN_OY + 33 * T], desc: "Hearthvale's fields water themselves" },
  },
};
const YARD_KEYS = Object.keys(YARD.builds);
const yardOf = pr => { const Y = pr.yard || (pr.yard = {}); Y.fed = Y.fed || {}; Y.built = Y.built || {}; Y.kept = Y.kept || []; return Y; };
const built = (pr, id) => !!yardOf(pr).built[id];
// where each kept animal lives: beside the barn
const barnSpot = i => ({ x: YARD.builds.barn.at[0] - 30 + (i % 2) * 62, y: YARD.builds.barn.at[1] - 92 + Math.floor(i / 2) * 34 });
// each world frame (animals.js): the kept animals and any buildings not yet standing
function yardTick(game, w) {
  const pr = game.profile, Y = yardOf(pr); w.yardUp = w.yardUp || {};
  for (const id of YARD_KEYS) if (Y.built[id] && !w.yardUp[id]) { w.yardUp[id] = true; yardRaise(w, id); }
  Y.kept.forEach((k, i) => { const key = `k${i}`; if (w.animals.some(A => A.yardKey === key)) return; const s = barnSpot(i), at = findOpen(w, s.x, s.y); addAnimal(w, k, at.x, at.y, { x: at.x, y: at.y }, ANIMALS.farmLeash); const A = w.animals[w.animals.length - 1]; A.farm = true; A.yardKey = key; });
  const p = w.player; let near = null, nd = YARD.reach;
  for (const A of w.animals) { if (!A.farm || !A.yardKey) continue; const d = Math.hypot(A.x - p.x, A.y - p.y); if (d < nd) { nd = d; near = A; } }
  w.yardNear = near;
}
function yardRaise(w, id) {
  const B = YARD.builds[id], [bank, fi] = B.sprite, r = objRec(bank, fi); if (!r) return;
  const o = makeMapObject([+bank, fi, Math.round(B.at[0] - r[4] - r[2] / 2), Math.round(B.at[1] - r[5] - r[3]), true]); if (o) w.objects.push(o);
}
// 'hungry', 'busy' or 'ready'
function yardState(pr, A) { const at = yardOf(pr).fed[A.yardKey]; return at == null ? 'hungry' : wellClock(pr) >= at + YARD.make ? 'ready' : 'busy'; }
// Enter beside a farm animal (home.js)
function yardTend(game, w) {
  const A = w.yardNear; if (!A) return false;
  const pr = game.profile, Y = yardOf(pr), st = yardState(pr, A), good = YARD.goods[A.k];
  if (st === 'hungry') {
    const food = YARD.feed.find(id => itemCount(pr, id) > 0);
    if (!food) { game.toast(`The ${A.k} is hungry. Feed it a crop: wheat, carrots, berries, tomatoes or pumpkins`, '#ff8a8a'); return true; }
    addItem(pr, food, -1); Y.fed[A.yardKey] = wellClock(pr); if (food === 'feed') (Y.rich = Y.rich || {})[A.yardKey] = true; farmXp(game, 1); game.save();
    game.toast(`Fed the ${A.k} ${ITEMS[food].name}. It will have ${ITEMS[good].name} in ${Math.round(YARD.make / (DAY.len / 24))} hours`, '#b8ff8a'); return true;
  }
  if (st === 'busy') { game.toast(`The ${A.k} is content. ${ITEMS[good].name} in ${Math.ceil((Y.fed[A.yardKey] + YARD.make - wellClock(pr)) / (DAY.len / 24))} hours`, '#c9c1a8'); return true; }
  const rich = Y.rich && Y.rich[A.yardKey], n = (A.k === 'chicken' && Y.built.coop ? 2 : 1) + (rich ? 1 : 0); addItem(pr, good, n); delete Y.fed[A.yardKey]; if (rich) delete Y.rich[A.yardKey]; farmXp(game, YARD.xp); seasonGain(game, SEASON.pts.harvest, 'farm');
  w.rings.push({ x: A.x, y: A.y, r: 18, t: 0, col: '#ffd27a' }); game.toast(`Collected ${n} × ${ITEMS[good].name}`, '#ffd27a'); game.save(); return true;
}
// Enter beside the barn with animals in tow: they move in
function nearBarn(w) { const B = YARD.builds.barn.at; return Math.hypot(w.player.x - B[0], w.player.y - (B[1] + 8)) < YARD.barnReach; }
function barnKeep(game, w) {
  const pr = game.profile, Y = yardOf(pr), L = animalLeads(w); if (!Y.built.barn || !L.length || !nearBarn(w)) return false;
  const room = YARD.barnCap - Y.kept.length; if (room <= 0) { game.toast(`The barn is full (${YARD.barnCap} animals)`, '#ff8a8a'); return true; }
  const go = L.slice(0, room); for (const A of go) { Y.kept.push(A.k); animalFree(A); } w.animals = w.animals.filter(A => !go.includes(A)); game.ledAnimals = animalLeads(w).map(A => A.k);
  game.toast(`${go.length} animal${go.length > 1 ? 's' : ''} moved into the barn (${Y.kept.length}/${YARD.barnCap})`, '#ffd27a'); game.save(); return true;
}
// once a second, wherever you are (ripeTick): the Water Mill keeps Hearthvale's fields wet
function millTick(pr) {
  if (!built(pr, 'mill') || !pr.farm) return;
  farmPlots().forEach((c, i) => { const P = pr.farm[i]; if (c.town != null || !P || !P.crop || plotWet(P)) return; settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(farmer(pr).sk.soak)); });
}
// buying a building (home.js, the Farm Board's lower rows)
function yardBuild(game, id) {
  const pr = game.profile, B = YARD.builds[id], Y = yardOf(pr), F = farmer(pr);
  if (Y.built[id]) { game.toast(`${B.name}: ${B.desc}`, '#c9c1a8'); return; }
  if (F.lv < B.lv) { game.toast(`${B.name} needs Farm Level ${B.lv}`, '#ff8a8a'); return; }
  if ((pr.gold || 0) < B.gold) { game.toast(`${B.name} costs ${fmtG(B.gold)}`, '#ff8a8a'); return; }
  pr.gold -= B.gold; Y.built[id] = true; game.toast(`${B.name} built! ${B.desc}`, '#ffd23f'); game.save();
}
const yardRows = pr => YARD_KEYS.map(id => { const B = YARD.builds[id], F = farmer(pr), has = built(pr, id), can = F.lv >= B.lv && (pr.gold || 0) >= B.gold;
  return { draw: objRow(B.sprite[0], B.sprite[1]), name: `BUILD: ${B.name}`, sub: `${B.desc} · needs Farm Level ${B.lv}`, right: has ? 'BUILT' : fmtG(B.gold), rightCol: has ? '#ffd23f' : can ? '#8fffb0' : '#9a917c' }; });
// what a farm animal shows over its head (animals.js)
function drawYardMark(pr, A, near) {
  if (!A.yardKey) return; const st = yardState(pr, A), y = A.y - (A.k === 'chicken' ? 22 : 40), good = YARD.goods[A.k];
  if (st === 'ready') iconCentered('items', itemIcon(good), A.x, y + Math.sin(performance.now() / 260) * 1.5, 14);
  else if (st === 'hungry') { ctx.save(); ctx.globalAlpha = 0.75; iconCentered('items', itemIcon('wheat'), A.x, y, 10); ctx.restore(); }
  if (near) text(st === 'hungry' ? 'Enter: feed' : st === 'ready' ? `Enter: collect ${ITEMS[good].name}` : 'Content', A.x, y - 12, '#ffe9a8', 7);
}
// PLOTS: every farm starts with four open plots. The rest are bought one at a time at that farm's own board, dearer each time.
// pr.yard.open[plot index] = true. Plots already in use when this arrived stay open.
const PLOTS = { start: 4, cost: n => 200 + (n - 4) * 120, boardUp: 40 };
const plotsOf = town => farmPlots().map((c, i) => (c.town == null ? town == null : c.town === town) ? i : -1).filter(i => i >= 0);
function plotsOpen(pr) {
  const Y = yardOf(pr); if (Y.open) return Y.open; Y.open = {};
  for (const t of [null, ...OUTPOSTS.map(O => O.i)]) plotsOf(t).slice(0, PLOTS.start).forEach(i => { Y.open[i] = true; });
  (pr.farm || []).forEach((P, i) => { if (P) Y.open[i] = true; });
  return Y.open;
}
const plotOpen = (pr, i) => !!plotsOpen(pr)[i];
const openCount = (pr, town) => plotsOf(town).filter(i => plotOpen(pr, i)).length;
function plotBuy(game, town) {
  const pr = game.profile, L = plotsOf(town), next = L.find(i => !plotOpen(pr, i)), n = openCount(pr, town);
  if (town != null && !ownsTownHome(pr, town)) { game.toast(`Buy the house in ${OUTPOSTS[town].name} to farm here`, '#ffd27a'); return; }
  if (next == null) { game.toast('Every plot here is open', '#c9c1a8'); return; }
  const g = PLOTS.cost(n); if ((pr.gold || 0) < g) { game.toast(`The next plot costs ${fmtG(g)}`, '#ff8a8a'); return; }
  pr.gold -= g; plotsOpen(pr)[next] = true; game.toast(`Plot unlocked! ${n + 1} of ${L.length} open here`, '#b8ff8a'); game.save();
}
function plotRow(pr, town) {
  const L = plotsOf(town), n = openCount(pr, town), done = n >= L.length, sale = town != null && !ownsTownHome(pr, town), g = PLOTS.cost(n);
  return { icon: ITEM2_BASE + 906, name: `UNLOCK A PLOT · ${town == null ? 'Hearthvale' : OUTPOSTS[town].name}  (${n}/${L.length})`, sub: sale ? `Buy the house in ${OUTPOSTS[town].name} to farm here` : done ? 'Every plot here is open' : 'Opens the next plot on this farm · Enter to buy',
    right: done ? 'ALL OPEN' : sale ? 'LOCKED' : fmtG(g), rightCol: done ? '#ffd23f' : !sale && (pr.gold || 0) >= g ? '#8fffb0' : '#9a917c' };
}
// the outpost farms have their own boards, beside their wells
const townBoard = O => ({ x: O.well.x, y: O.well.y + PLOTS.boardUp });
const nearTownBoard = w => (w.overworld && !w.interior && OUTPOSTS.find(O => { const B = townBoard(O); return Math.hypot(w.player.x - B.x, w.player.y - B.y) < 26; })) || null;

;
// ==== js/farmrow.js ====
'use strict';
// GATHER THE ROW: harvesting a ripe plot (Enter, home.js plotInteract) also harvests every ripe plot next to it in the same row
// of the same field, outwards both ways until a plot that is not ripe. Each plot is harvested exactly as by hand (its yield,
// seeds back, Golden Harvest, Farm XP), but their messages are gathered into one: "Harvested 12 × Wheat, 3 × Carrot".
// Golden Harvest and Farm Level messages still show on their own.
{
  const pi = plotInteract;
  plotInteract = (game, i) => {
    const pr = game.profile, farm = farmOf(pr), P = farm[i], c = farmPlots()[i];
    if (!P || !P.crop || plotProgress(P, pr) < 1 || !c) return pi(game, i);
    const row = [i];
    for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) {
      const Q = farm[j], cj = farmPlots()[j];
      if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || !Q || !Q.crop || plotProgress(Q, pr) < 1 || plotLocked(pr, j) || !plotOpen(pr, j)) break;
      row.push(j);
    }
    if (row.length === 1) return pi(game, i);
    const got = {}, seeds = {}, keep = [], toast = game.toast;
    game.toast = (s, col) => {   // the per-plot harvest lines are counted; anything else (Golden Harvest, Farm Level) shows as usual
      const h = /^Harvested (\d+) × (.+?)(?: \+ (\d+) (.+?))?! \(/.exec(s);
      if (h) { got[h[2]] = (got[h[2]] || 0) + +h[1]; if (h[3]) seeds[h[4]] = (seeds[h[4]] || 0) + +h[3]; return; }
      keep.push([s, col]);
    };
    try { for (const j of row) pi(game, j); } finally { game.toast = toast; }
    const list = Object.entries(got).map(([k, n]) => `${n} × ${k}`).join(', '), sl = Object.entries(seeds).map(([k, n]) => `${n} ${k}`).join(', ');
    const hot = typeof marketCrop === 'function' && got[ITEMS[marketCrop()].name] ? ` · ${ITEMS[marketCrop()].name} is in demand at the store today` : '';
    game.toast(`Harvested the row: ${list}${sl ? ` + ${sl}` : ''}!${hot}`, '#8fffb0');
    for (const [s, col] of keep) game.toast(s, col);
  };
}
// TEND THE YARD: Enter beside a farm animal (farmyard.js yardTend) also looks after every other farm animal within
// FARM_TEND.r of you, each exactly as by hand (fed from your crops, or its egg / milk / wool / truffle collected); one message
// sums it up: "Fed 2 animals · Collected 2 × Egg, 1 × Milk". "Still content" lines are left out when others were tended.
const FARM_TEND = { r: 70 };
{
  const yt = yardTend;
  yardTend = (game, w) => {
    const first = w.yardNear; if (!first) return yt(game, w);
    const p = w.player, more = (w.animals || []).filter(A => A !== first && A.farm && A.yardKey && Math.hypot(A.x - p.x, A.y - p.y) < FARM_TEND.r);
    if (!more.length) return yt(game, w);
    let fed = 0; const got = {}, other = [], toast = game.toast;
    game.toast = (s, col) => {
      let m;
      if (/^Fed the /.test(s)) { fed++; return; }
      if ((m = /^Collected (\d+) × (.+)$/.exec(s))) { got[m[2]] = (got[m[2]] || 0) + +m[1]; return; }
      other.push([s, col]);
    };
    let r;
    try { for (const A of [first, ...more]) { w.yardNear = A; const x = yt(game, w); if (A === first) r = x; } } finally { w.yardNear = first; game.toast = toast; }
    const parts = []; if (fed) parts.push(`Fed ${fed} animal${fed > 1 ? 's' : ''}`);
    const g = Object.entries(got).map(([k, n]) => `${n} × ${k}`).join(', '); if (g) parts.push(`Collected ${g}`);
    if (parts.length) { game.toast(parts.join(' · '), got && g ? '#ffd27a' : '#b8ff8a'); for (const [s, col] of other) if (!/is content/.test(s)) game.toast(s, col); }
    else if (other.length) game.toast(other[0][0], other[0][1]);   // (nothing done: the first animal's own message, e.g. still content or no food)
    return r;
  };
}
// ANIMALS READY: when an animal you fed has its egg, milk, wool or truffle waiting (farmyard.js: fed + YARD.make on the game
// clock), one soft message says so, like the ripe crops' one. Told once per feeding (Y.told), checked with the ripe check.
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { const r = rt(game, dt); yardReadyTick(game); return r; };
}
function yardReadyTick(game) {
  const pr = game.profile; if (!pr || !pr.yard || !pr.yard.fed) return;
  const Y = yardOf(pr), T0 = Y.told = Y.told || {}, now = wellClock(pr); let n = 0;
  for (const k in Y.fed) { if (now >= Y.fed[k] + YARD.make && T0[k] !== Y.fed[k]) { T0[k] = Y.fed[k]; n++; } }
  for (const k in T0) if (!(k in Y.fed)) delete T0[k];   // (collected: forget it)
  if (n) game.toast(`${n > 1 ? `${n} of your farm animals have` : 'One of your farm animals has'} something for you: collect it at the farm (Enter)`, '#ffd27a');
}
// MARKET DAY: each real day one ordinary crop is in demand (the same for everyone, by the date) and sells for MARKET.mul times
// its price at the Grocer's sell list (shop.js shopRows), marked there and listed first; the Grocer now buys every crop you
// grow at its listed price (before, crops had no buyer and only paid through farm orders); the Farm Board's FARM page names it. Rare crops,
// meals and other goods are unchanged.
const MARKET = { mul: 2 };
function marketCrop(d = dayNo()) {
  const list = Object.keys(CROPS).filter(k => !CROPS[k].long && ITEMS[k] && ITEMS[k].sell).sort();
  let x = Math.imul(d ^ 0x5bd1e995, 0x27d4eb2d); x ^= x >>> 15; return list[(x >>> 0) % list.length];
}
{
  const sr = shopRows;
  shopRows = (game, m) => {
    const rows = sr(game, m), c = marketCrop(), pr = game.profile;
    // the Grocer (any shop that is not a smith) now buys your crops too: they had no buyer before, only farm orders
    if (m.tab === 1 && !(m.role in GEAR_SHOPS)) {
      const crops = Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && ITEMS[id].sell && (ITEMS[id].kind === 'crop' || (ITEMS[id].kind === 'rare' && CROPS[id])));
      crops.sort((a, b) => (b === c) - (a === c) || ITEMS[b].sell - ITEMS[a].sell);
      rows.unshift(...crops.map(id => ({ item: id, icon: itemIcon(id), name: `${ITEMS[id].name}  ×${pr.items[id]}`, sub: ITEMS[id].desc.split(' SNACK')[0], right: `+${ITEMS[id].sell} G`, value: ITEMS[id].sell })));
    }
    for (const r of rows) if (r.item === c && r.value != null && !r.market) { r.market = true; r.value *= MARKET.mul; r.right = `+${r.value} G ★`; r.name = `${r.name}  · in demand today`; }
    return rows;
  };
}
// SELL THE STACK: in a non-gear shop's SELL tab, R sells every one of the chosen crop or farm item at once (at today's
// market price when it is in demand), so a big harvest isn't one press per piece. The key line says so (shop.js).
{
  const us = updateShop;
  updateShop = (game, m) => {
    if (m.tab === 1 && !(m.role in GEAR_SHOPS) && hit('KeyR')) {
      const pr = game.profile, r = shopRows(game, m)[m.cur];
      if (r && r.item && r.value != null) {
        const n = itemCount(pr, r.item), g = n * r.value;
        if (n > 0) { addItem(pr, r.item, -n); pr.gold = (pr.gold || 0) + g; game.save(); game.toast(`Sold ${n} × ${ITEMS[r.item].name} for ${g} G${r.market ? ' (in demand today)' : ''}`, '#ffd23f'); const left = shopRows(game, m).length; m.cur = Math.min(m.cur, Math.max(0, left - 1)); }
        return;
      }
    }
    return us(game, m);
  };
}

;
// ==== js/craft.js ====
'use strict';
// THE WORKSHOP (Z, anywhere): every material now leads somewhere. Ore and herbs come from the Wilds' nodes, leather, dust and gems from
// monsters and chests, wool, milk, eggs and truffles from the farmyard, water from fishing, bones and hides from the butcher.
//   MATERIALS  ore + wood become alloys, wool and wheat become thread and cloth, hides become worked leather
//   GEAR       those forge gear of a chosen slot and rank: always Fine or better, often part of a set
//   UPGRADE    raise a piece's quality, attune it to a set, set a stone in it, or salvage it back into metal
//   FARM       fertilizer, hoes, animal feed, cheese, rare seeds, and the potions and rope you carry
//   BOOK       every material: where it comes from and what it makes
// A need is [material, count]: a number is a Zenonia 2 good (pr.goods), a string a home item (pr.items).
const MAT = { copper: 949, iron: 950, mithril: 951, thorium: 952, linen: 955, woolCloth: 956, runicCloth: 957, thinL: 958, thickL: 959, strongL: 960, runicD: 961, mysticD: 962, fairyD: 963,
  herb: 964, leaf: 965, chive: 966, pine: 967, oak: 968, birch: 969, willow: 1066, pillar: 970, silver: 971, goldSt: 972, linenT: 976, woolT: 977, bottle: 982, waterP: 991, waterL: 992, waterLife: 993,
  bronze: 997, steel: 1000, adaman: 1001, orhalcon: 1002, knotL: 1006, enchL: 1007, runeL: 1008, bone: 1035, mirror: 1036, blue: 1037, yellow: 1038, green: 1039, red: 1040, orb: 1044, sky: 1045,
  fert: 1047, goldP: 1055, scrap: 1059, lava: 1060, salt: 1021, spice: 1022, supp: 943, lowHoe: 906, midHoe: 907, highHoe: 908, magicHoe: 1089, impact: 1076, swiftS: 1077, wealth: 1078, fortune: 1079,
  castIron: 998, sarona: 999, halcon: 953, orcon: 954, frameI: 973, frameM: 974, frameT: 975, runicT: 978, dyeA: 979, dyeS: 980, dyeE: 981, crystalB: 983, magicB: 984, marbleG: 985, marbleC: 986, marbleM: 987, paperT: 988, paperK: 989, parch: 990,
  waterE: 994, waterD: 995, waterU: 996, scrollL: 1003, scrollW: 1004, scrollR: 1005, hiltD: 1009, hiltR: 1010, hiltO: 1011, barS: 1012, barM: 1013, barL: 1014, ench1: 1015, ench2: 1016, ench3: 1017, gongB: 1018, gongC: 1019, gongS: 1020,
  sheS: 902, sheM: 903, sheL: 904, sheXL: 905, comW: 944, comA: 945, comI: 946, comO: 947, omni: 937, origin: 1069 };
const M = MAT;
const CR_BAND = { tier: [2, 4, 6, 8], alloy: [M.bronze, M.steel, M.adaman, M.orhalcon], leather: [M.knotL, M.enchL, M.runeL, M.runeL], cloth: [M.linen, M.woolCloth, M.runicCloth, M.runicCloth], gem: [M.yellow, M.blue, M.green, M.red], dust: [M.runicD, M.mysticD, M.fairyD, M.fairyD] };
const crBand = t => t <= 2 ? 0 : t <= 4 ? 1 : t <= 6 ? 2 : 3;
const CR_SLOT = { weapon: (b, l, c, g, d) => [[b, 3], [l, 1]], body: (b, l) => [[b, 2], [l, 2]], head: (b, l, c) => [[b, 2], [c, 1]], boots: (b, l, c) => [[l, 2], [c, 1]], accessory: (b, l, c, g) => [[b, 1], [g, 1]], trinket: (b, l, c, g, d) => [[g, 1], [d, 2]] };
const CRAFT = { goldPerRank: 60, setChance: 0.5, tabs: ['MATERIALS', 'GEAR', 'UPGRADE', 'FARM', 'BOOK'], dropChance: 0.65, gemChance: 0.08, nodeGem: 0.08, waterChance: 0.35, pill: { x: 6, y: VH - 126, w: 74, h: 14 }, col: '#ffc27a',
  hoe: [[M.magicHoe, 1], [M.highHoe, 0.5], [M.midHoe, 0.3], [M.lowHoe, 0.15]], fertGrow: 1.5,
  ore: [[M.copper, M.scrap], [M.iron, M.pillar], [M.mithril, M.silver, M.lava], [M.thorium, M.goldSt, M.lava]], herb: [[M.herb, M.pine], [M.chive, M.oak], [M.leaf, M.birch], [M.leaf, M.willow]],
  drops: [[M.thinL, M.runicD, M.bone], [M.thickL, M.mysticD, M.orb, M.bone], [M.strongL, M.fairyD, M.sky, M.goldP], [M.strongL, M.fairyD, M.sky, M.mirror]], water: [M.waterP, M.waterP, M.waterL, M.waterL, M.waterLife] };
const CRAFT_LIST = [
  [{ out: M.bronze, need: [[M.copper, 2], [M.pine, 1]] }, { out: M.steel, need: [[M.iron, 2], [M.oak, 1]] }, { out: M.adaman, need: [[M.mithril, 2], [M.birch, 1]] }, { out: M.orhalcon, need: [[M.thorium, 2], [M.willow, 1]] },
    { out: M.linenT, n: 2, need: [['wheat', 4]] }, { out: M.woolT, n: 2, need: [['wool', 1]] }, { out: M.linen, need: [[M.linenT, 2]] }, { out: M.woolCloth, need: [[M.woolT, 2]] }, { out: M.runicCloth, need: [[M.woolCloth, 1], [M.runicD, 2]] },
    { out: M.knotL, need: [[M.thinL, 2], [M.linenT, 1]] }, { out: M.enchL, need: [[M.thickL, 2], [M.mysticD, 1]] }, { out: M.runeL, need: [[M.strongL, 2], [M.fairyD, 1]] },
    { out: M.bottle, n: 2, need: [[M.pillar, 1]] }, { out: M.salt, n: 2, need: [[M.waterP, 1], [M.pillar, 1]] }, { out: M.supp, need: [['egg', 1], [M.herb, 1], [M.waterP, 1]] },
    { out: M.impact, need: [[M.lava, 2], [M.red, 1]] }, { out: M.swiftS, need: [[M.sky, 1], [M.green, 1]] }, { out: M.wealth, need: [[M.goldP, 1], [M.yellow, 1]] }, { out: M.fortune, need: [[M.orb, 2], [M.blue, 1]] },
    // the odd materials the monsters drop: these rows stay hidden until you hold something that goes into them, so the list stays short
    ...[{ out: M.castIron, need: [[M.iron, 2], [M.scrap, 1]] }, { out: M.sarona, need: [[M.mithril, 2], [M.silver, 1]] }, { out: M.halcon, need: [[M.thorium, 1], [M.silver, 2]] }, { out: M.orcon, need: [[M.halcon, 2], [M.lava, 1]] },
      { out: M.frameI, need: [[M.iron, 3]] }, { out: M.frameM, need: [[M.mithril, 3]] }, { out: M.frameT, need: [[M.thorium, 3]] }, { out: M.runicT, need: [[M.woolT, 2], [M.runicD, 1]] }, { out: M.hiltD, need: [[M.bronze, 1], [M.pine, 2]] }, { out: M.hiltR, need: [[M.steel, 1], [M.runicT, 1]] }, { out: M.hiltO, need: [[M.orcon, 1], [M.willow, 2]] },
      { out: M.barS, need: [[M.bronze, 2]] }, { out: M.barM, need: [[M.castIron, 2]] }, { out: M.barL, need: [[M.sarona, 2]] }, { out: M.gongB, need: [[M.bronze, 3]] }, { out: M.gongC, need: [[M.castIron, 3]] }, { out: M.gongS, need: [[M.sarona, 3]] },
      { out: M.paperT, need: [[M.linenT, 2]] }, { out: M.paperK, need: [[M.woolT, 2]] }, { out: M.parch, need: [[M.thinL, 1], [M.paperK, 1]] }, { out: M.crystalB, need: [[M.bottle, 2], [M.mysticD, 1]] }, { out: M.magicB, need: [[M.crystalB, 2], [M.fairyD, 1]] },
      { out: M.marbleG, need: [[M.bottle, 2]] }, { out: M.marbleC, need: [[M.marbleG, 2], [M.mysticD, 1]] }, { out: M.marbleM, need: [[M.marbleC, 2], [M.fairyD, 1]] }, { out: M.waterE, need: [[M.waterP, 2], [M.runicD, 1]] }, { out: M.waterD, need: [[M.waterL, 2], [M.mysticD, 1]] }, { out: M.waterU, need: [[M.waterLife, 1], [M.fairyD, 2]] },
      { out: M.ench1, need: [[M.waterE, 1], [M.marbleG, 1], [M.paperT, 1]] }, { out: M.ench2, need: [[M.waterD, 1], [M.marbleC, 1], [M.paperK, 1]] }, { out: M.ench3, need: [[M.waterU, 1], [M.marbleM, 1], [M.parch, 1]] },
      { out: M.scrollL, need: [[M.linen, 1], [M.paperT, 1]] }, { out: M.scrollW, need: [[M.woolCloth, 1], [M.paperK, 1]] }, { out: M.scrollR, need: [[M.runicCloth, 1], [M.parch, 1]] }, { out: M.comW, need: [[M.scrollL, 1], [M.runicD, 2]] }, { out: M.comA, need: [[M.scrollW, 1], [M.mysticD, 1]] }, { out: M.comO, need: [[M.scrollR, 1], [M.fairyD, 1]] }, { out: M.comI, need: [[M.paperT, 2], [M.runicD, 1]] },
      { out: M.sheS, need: [[M.scrap, 2], [M.pillar, 1]] }, { out: M.sheM, need: [[M.castIron, 1], [M.pillar, 2]] }, { out: M.sheL, need: [[M.sarona, 1], [M.silver, 2]] }, { out: M.sheXL, need: [[M.orcon, 1], [M.goldSt, 2]] },
      { out: M.dyeA, need: [[M.herb, 2], [M.waterP, 1]] }, { out: M.dyeS, need: [[M.salt, 2], [M.chive, 1]] }, { out: M.dyeE, need: [[M.comI, 1], [M.fairyD, 1]] }, { out: M.omni, need: [[M.crystalB, 1], [M.chive, 2], [M.herb, 2]] }, { out: M.origin, need: [[M.magicB, 1], [M.waterLife, 1]] }].map(R => ({ ...R, late: true }))],
  CR_BAND.tier.flatMap((tier, i) => GEAR_SLOTS.map(slot => ({ gear: slot, tier, gold: CRAFT.goldPerRank * (tier + 1), need: CR_SLOT[slot](CR_BAND.alloy[i], CR_BAND.leather[i], CR_BAND.cloth[i], CR_BAND.gem[i], CR_BAND.dust[i]) }))),
  null,
  [{ out: M.fert, n: 2, need: [[M.bone, 1], ['wheat', 2]] }, { out: 'feed', n: 3, need: [['wheat', 3], ['carrot', 2]] }, { out: M.lowHoe, need: [[M.bronze, 2], [M.pine, 2]] }, { out: M.midHoe, need: [[M.steel, 2], [M.oak, 2]] }, { out: M.highHoe, need: [[M.adaman, 2], [M.birch, 2]] }, { out: M.magicHoe, need: [[M.orhalcon, 2], [M.willow, 2], [M.fairyD, 2]] },
    { out: 'cheese', need: [['milk', 2], [M.salt, 1]] }, { out: M.spice, need: [['truffle', 1], [M.salt, 1]] }, { out: 'seed_moonflower', need: [['truffle', 1], [M.fairyD, 1], ['berry', 3]] }, { out: 'seed_dragonfruit', need: [['truffle', 2], [M.lava, 1], ['moonflower', 1]] },
    { out: potionIdx(10), n: 2, need: [[M.herb, 2], [M.bottle, 1]] }, { out: potionIdx(26), n: 2, need: [[M.chive, 2], [M.bottle, 1]] }, { out: 'rope', need: [[M.linenT, 4], ['wool', 1]] }],
];
const CR_STONES = { [M.impact]: 'brutal', [M.swiftS]: 'swift', [M.wealth]: 'regen', [M.fortune]: 'crit' };
const crNeedUp = g => { const i = crBand(g.tier); return { alloy: CR_BAND.alloy[i], dust: CR_BAND.dust[i] }; };
const crTopSet = () => { const W = wornSets(GAME.profile); return Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0] || null; };
const crSpare = (pr, g) => !Object.values(pr.eq || {}).includes(g.uid);
const crTwin = g => { const pr = GAME.profile; return pr.gear.find(x => x !== g && x.slot === g.slot && x.tier === g.tier && crSpare(pr, x)); };
function crCombine(g) {   // a scroll, and the part that suits the slot
  const i = crBand(g.tier), W = g.slot === 'weapon', Bd = g.slot === 'body', Ar = Bd || g.slot === 'head' || g.slot === 'boots';
  const part = (W ? [M.hiltD, M.hiltR, M.hiltO, M.hiltO] : Bd ? [M.frameI, M.frameM, M.frameT, M.frameT] : Ar ? [M.barS, M.barM, M.barL, M.barL] : [M.gongB, M.gongC, M.gongS, M.gongS])[i];
  return [[W ? M.comW : Ar ? M.comA : M.comO, 1], [part, 1]];
}
const CR_UPS = [
  { id: 'polish', name: 'Polish', desc: 'One step up in quality, and stronger for it', fit: g => (g.q || 0) < GEAR_QUALITY.length - 1, need: g => [[crNeedUp(g).alloy, 2], [M.supp, 1]],
    apply: (pr, g) => { gearQuality(g, (g.q || 0) + 1); return `${g.name} is now ${GEAR_QUALITY[g.q].name}`; } },
  { id: 'attune', name: 'Attune', desc: 'Bind a piece with no set to a random set', fit: g => !g.set, need: g => [[M.mirror, 1], [crNeedUp(g).dust, 3]],
    apply: (pr, g) => { g.set = pick(Object.keys(GEAR_SETS)); return `${g.name} joins the ${GEAR_SETS[g.set].name} set`; } },
  ...Object.keys(CR_STONES).map(k => ({ id: 's' + k, stone: +k, name: `Set ${Z2_ITEM[k].name}`, desc: `A socket for it: ${PASSIVES[CR_STONES[k]].name}. One stone a piece`, fit: g => !g.sock, need: () => [[+k, 1]],
    apply: (pr, g) => { const id = CR_STONES[k]; g.sock = id; (g.bonus = g.bonus || []); if (!g.bonus.some(b => b.id === id)) g.bonus.push({ id, tier: Math.max(1, g.tier - 2), mul: 1 }); return `${Z2_ITEM[k].name} set in ${g.name}`; } })),
  { id: 'dye', icon: M.dyeA, name: 'Dye', desc: 'Change a set piece to the set you wear the most of', fit: g => !!g.set && !!crTopSet() && g.set !== crTopSet(), need: g => [[[M.dyeA, M.dyeS, M.dyeE, M.dyeE][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.set = crTopSet(); return `${g.name} is dyed to the ${GEAR_SETS[g.set].name} set`; } },
  { id: 'hone', icon: M.sheS, name: 'Hone', desc: 'All its stats +10%. Once a piece', fit: g => !g.honed, need: g => [[[M.sheS, M.sheM, M.sheL, M.sheXL][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.honed = true; for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * 1.1); return `${g.name} is honed`; } },
  { id: 'enchant', icon: M.ench1, name: 'Enchant', desc: 'Add a random passive. Up to three on a piece', fit: g => (g.bonus || []).length < 3, need: g => [[[M.ench1, M.ench2, M.ench3, M.ench3][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.bonus = g.bonus || []; const id = pick(PASSIVE_IDS.filter(p => !g.bonus.some(b => b.id === p))); g.bonus.push({ id, tier: Math.max(1, g.tier - 3), mul: 1 }); return `${g.name} gains ${PASSIVES[id].name}`; } },
  { id: 'combine', icon: M.comW, name: 'Combine', desc: 'Two spare pieces, same slot and rank, make one a rank higher', bag: true, fit: g => g.tier < RANKS.length - 1 && !!crTwin(g), need: g => crCombine(g),
    apply: (pr, g) => { const t = crTwin(g), n = makeGear(g.slot, g.tier + 1, pr.cls); if (!n.q) gearQuality(n, 1); pr.gear = pr.gear.filter(x => x !== g && x !== t); pr.gear.push(n); return `Combined into ${n.name}! It's in your bag`; } },
  { id: 'salvage', name: 'Salvage', desc: 'Break a spare piece in your bag into metal and dust', bag: true, fit: () => true, need: () => [],
    apply: (pr, g) => { const { alloy, dust } = crNeedUp(g), a = 1 + (g.q || 0); matGive(pr, alloy, a); matGive(pr, dust, 1); pr.gear = pr.gear.filter(x => x !== g); return `Salvaged into ${a} × ${matName(alloy)} and ${matName(dust)}`; } },
];
const CR_FROM = { [M.copper]: 'Ore veins, Verdant Fields', [M.iron]: 'Ore veins, Twilight Grove', [M.mithril]: 'Ore veins, Skyreach Isles', [M.thorium]: 'Ore veins, Frozen Abyss', [M.scrap]: 'Ore veins, Verdant Fields', [M.pillar]: 'Ore veins, Twilight Grove', [M.silver]: 'Ore veins, Skyreach Isles', [M.goldSt]: 'Ore veins, Frozen Abyss', [M.lava]: 'Ore veins, Skyreach Isles and beyond',
  [M.herb]: 'Herb patches, Verdant Fields', [M.pine]: 'Herb patches, Verdant Fields', [M.chive]: 'Herb patches, Twilight Grove', [M.oak]: 'Herb patches, Twilight Grove', [M.leaf]: 'Herb patches, Ember and Frozen', [M.birch]: 'Herb patches, Skyreach Isles', [M.willow]: 'Herb patches, Frozen Abyss',
  [M.thinL]: 'Weak monsters, the butcher', [M.thickL]: 'Rank C–B monsters', [M.strongL]: 'Rank A and up monsters', [M.runicD]: 'Weak monsters', [M.mysticD]: 'Rank C–B monsters', [M.fairyD]: 'Rank A and up monsters', [M.bone]: 'Monsters, the butcher', [M.orb]: 'Rank C–B monsters', [M.sky]: 'Rank A and up monsters', [M.goldP]: 'Rank A–S monsters', [M.mirror]: 'Rank SS and up monsters',
  [M.blue]: 'Monsters, ore veins', [M.yellow]: 'Monsters, ore veins', [M.green]: 'Monsters, ore veins', [M.red]: 'Monsters, ore veins', [M.waterP]: 'Fishing', [M.waterL]: 'Fishing', [M.waterLife]: 'Fishing, rare catches',
  wheat: 'Farm', carrot: 'Farm', berry: 'Farm', moonflower: 'Farm', wool: 'Your sheep', milk: 'Your cows', egg: 'Your chickens', truffle: 'Your pigs' };
const crIsGood = r => typeof r === 'number';
const matName = r => crIsGood(r) ? (Z2_ITEM[r] || {}).name || 'Material' : ITEMS[r].name;
const matIcon = r => crIsGood(r) ? ITEM2_BASE + r : itemIcon(r);
const matHave = (pr, r) => crIsGood(r) ? (pr.goods || {})[r] || 0 : itemCount(pr, r);
function matGive(pr, r, n = 1) { if (!crIsGood(r)) { addItem(pr, r, n); return; } pr.goods = pr.goods || {}; pr.goods[r] = (pr.goods[r] || 0) + n; if (pr.goods[r] <= 0) delete pr.goods[r]; }
const crCan = (pr, need, gold = 0) => (pr.gold || 0) >= gold && need.every(([r, n]) => matHave(pr, r) >= n);
const crNeedText = (pr, need) => need.map(([r, n]) => `${matHave(pr, r) >= n ? '✓' : `${matHave(pr, r)}/`}${n} ${matName(r)}`).join('  ·  ');
// what a material makes, for the book and the bag
const CR_USES = {};
{ const add = (need, name) => need.forEach(([r]) => { const L = CR_USES[r] = CR_USES[r] || []; if (!L.includes(name)) L.push(name); });
  for (const L of CRAFT_LIST) if (L) for (const R of L) add(R.need, R.gear ? `${SLOT_LABEL[R.gear].toLowerCase()} gear` : matName(R.out));
  for (const U of CR_UPS) if (U.stone) add([[U.stone, 1]], 'a socket'); add([[M.mirror, 1]], 'attuning'); add([[M.supp, 1]], 'polishing');
  add([M.dyeA, M.dyeS, M.dyeE].map(r => [r]), 'dyeing a piece'); add([M.sheS, M.sheM, M.sheL, M.sheXL].map(r => [r]), 'honing'); add([M.ench1, M.ench2, M.ench3].map(r => [r]), 'enchanting');
  add([M.comW, M.comA, M.comO, M.hiltD, M.hiltR, M.hiltO, M.frameI, M.frameM, M.frameT, M.barS, M.barM, M.barL, M.gongB, M.gongC, M.gongS].map(r => [r]), 'combining gear'); }
const craftUses = r => (CR_USES[r] || []).slice(0, 4).join(', ');
const CR_BOOK = [...new Set([...Object.keys(CR_FROM).map(k => isNaN(k) ? k : +k), ...Object.keys(CR_USES).map(k => isNaN(k) ? k : +k)])].filter(r => crIsGood(r) ? Z2_ITEM[r] : ITEMS[r]);
// a piece's quality, moving its stats along with it
function gearQuality(g, q) {
  const k = GEAR_QUALITY[q].mul / GEAR_QUALITY[g.q || 0].mul; g.q = q;
  for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k);
}
// ---------------------------------------------------------------- where materials come from (the hooks)
function craftDrop(tier) {
  if (Math.random() >= CRAFT.dropChance) return null;
  const r = Math.random() < CRAFT.gemChance ? pick(CR_BAND.gem) : pick(CRAFT.drops[crBand(tier)]);
  return { idx: r, name: matName(r), icon: matIcon(r), tier: 0 };
}
function craftNode(pr, kind, zone) {
  const r = pick((kind === 'ore' ? CRAFT.ore : CRAFT.herb)[zone] || CRAFT.ore[0]), n = randi(1, 2); matGive(pr, r, n); let msg = ` · ${n} × ${matName(r)}`;
  if (kind === 'ore' && Math.random() < CRAFT.nodeGem) { const g = pick(CR_BAND.gem); matGive(pr, g, 1); msg += ` and a ${matName(g)}!`; }
  return msg;
}
function craftFish(pr, rar) { if (Math.random() >= CRAFT.waterChance) return ''; const r = CRAFT.water[rar] || M.waterP; matGive(pr, r, 1); return r; }
function craftButcher(pr, n) { matGive(pr, M.thinL, n); matGive(pr, M.bone, n); }
const hoeBonus = pr => { const H = CRAFT.hoe.find(([r]) => matHave(pr, r) > 0); return H ? H[1] : 0; };
function fertilize(pr, P) { if (matHave(pr, M.fert) <= 0) return false; matGive(pr, M.fert, -1); P.fert = true; return true; }
// ---------------------------------------------------------------- the menu
function craftMenu() { return { type: 'craft', tab: 0, cur: 0, scroll: 0, pick: null }; }
const crPieces = (pr, U) => pr.gear.filter(g => U.fit(g) && (!U.bag || !Object.values(pr.eq || {}).includes(g.uid)));
function craftRows(game, m) {
  const pr = game.profile;
  if (m.pick) return crPieces(pr, m.pick).map(g => { const need = m.pick.need(g); return { ref: g, need, icon: g.icon, name: g.name, sub: need.length ? crNeedText(pr, need) : `${SLOT_LABEL[g.slot]} · rank ${RANKS[g.tier]}`, dim: !crCan(pr, need), col: rankColor(g.tier), right: Object.values(pr.eq || {}).includes(g.uid) ? 'WORN' : '' }; });
  if (m.tab === 4) return CR_BOOK.map(r => ({ icon: matIcon(r), name: `${matName(r)}  ×${matHave(pr, r)}`, sub: `From: ${CR_FROM[r] || 'Crafted'}${craftUses(r) ? `  ·  Makes: ${craftUses(r)}` : ''}`, dim: !matHave(pr, r) }));
  if (m.tab === 2) return CR_UPS.map(U => ({ up: U, icon: U.stone ? matIcon(U.stone) : ITEM2_BASE + (U.icon || (U.id === 'salvage' ? 939 : U.id === 'polish' ? M.supp : M.mirror)), name: U.name, sub: U.desc, right: `${crPieces(pr, U).length} pieces`, rightCol: '#c9c1a8', dim: !crPieces(pr, U).length }));
  return CRAFT_LIST[m.tab].filter(R => !R.late || matHave(pr, R.out) > 0 || R.need.some(([r]) => matHave(pr, r) > 0)).map(R => ({ recipe: R, icon: R.gear ? (GEAR_SLOTS.includes(R.gear) ? SLOT_GHOST[R.gear] : 0) : matIcon(R.out), name: R.gear ? `${RANKS[R.tier]} ${SLOT_LABEL[R.gear]}` : `${matName(R.out)}${R.n ? ` ×${R.n}` : ''}`, col: R.gear ? rankColor(R.tier) : null, sub: crNeedText(pr, R.need), right: R.gold ? `${R.gold} G` : '', rightCol: (pr.gold || 0) >= (R.gold || 0) ? '#ffd23f' : '#ff8a8a', dim: !crCan(pr, R.need, R.gold) }));
}
function craftMake(game, R) {
  const pr = game.profile; if (!crCan(pr, R.need, R.gold || 0)) { game.toast('Missing materials: open the BOOK tab to see where they come from', '#ff8a8a'); return; }
  R.need.forEach(([r, n]) => matGive(pr, r, -n)); pr.gold = (pr.gold || 0) - (R.gold || 0);
  if (R.gear) {
    const g = makeGear(R.gear, R.tier, pr.cls); if (!g.q) gearQuality(g, 1); if (!g.set && Math.random() < CRAFT.setChance) g.set = pick(Object.keys(GEAR_SETS));
    pr.gear.push(g); game.toast(`Forged ${g.name}${g.set ? ` (${GEAR_SETS[g.set].name} set)` : ''}! It's in your bag`, '#ffd27a');
  } else { matGive(pr, R.out, R.n || 1); game.toast(`Made ${matName(R.out)}${R.n ? ` ×${R.n}` : ''}`, '#ffd27a'); }
  game.save();
}
function updateCraft(game, m) {
  const pr = game.profile, rows = craftRows(game, m), nav = panelNav(m, rows.length, m.pick ? 0 : CRAFT.tabs.length), r = rows[m.cur];
  if (nav.back) { if (m.pick) { m.pick = null; m.cur = 0; m.scroll = 0; } else game.closeMenu(); return; }
  if (hit('KeyZ') && !m.pick) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (m.pick) {
    if (!crCan(pr, r.need)) { game.toast('Missing materials: open the BOOK tab to see where they come from', '#ff8a8a'); return; }
    r.need.forEach(([q, n]) => matGive(pr, q, -n)); game.toast(m.pick.apply(pr, r.ref), '#ffd27a'); game.save(); game.refreshPlayer(); return;
  }
  if (r.up) { if (crPieces(pr, r.up).length) { m.pick = r.up; m.cur = 0; m.scroll = 0; } else game.toast('No piece of gear fits that', '#c9c1a8'); return; }
  if (r.recipe) craftMake(game, r.recipe);
}
function drawCraft(game, m, now) {
  const pr = game.profile;
  panelMenu(m, { title: m.pick ? m.pick.name.toUpperCase() : 'WORKSHOP', gold: pr.gold || 0, tabs: m.pick ? null : CRAFT.tabs, rows: craftRows(game, m), empty: 'Nothing to work on.', keys: m.pick ? '↑↓ choose a piece · Enter apply · Esc back' : m.tab === 4 ? '←→ tab · ↑↓ read · Esc close' : '←→ tab · ↑↓ choose · Enter make · Esc close' }, now);
}
function drawCraftPill(game, now) {
  const P = CRAFT.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, CRAFT.col, 'Z: Workshop', '#ffe9c8');   // (hud.js)
}

;
// ==== js/folkday.js ====
'use strict';
// A TOWNSPERSON'S DAY: the folk who are out (folk.js) go somewhere instead of pacing about: to a shop, a stall, the fountain, the mill.
// When they arrive they say something, in a small bubble you only see when you are close by.
// FAVOURS: about half of them want something small today (a "!" over their head). Talk to them to hear what, bring it, and they pay
// you back in gold and a useful material; in the outposts it earns Renown too. New favours each day. Animals don't ask.
const FOLK_DAY = { range: 320, speed: 28, sayMs: 2800, sayMax: 2, sayNear: 240, y: 65,
  shop: ['What is fresh today?', 'Just looking, thanks.', 'How much for that one?', 'Put it on my tab.', 'Anything new in?'],
  chat: ['Lovely day for it.', 'Did you hear about the seals?', 'Mind the Wilds, friend.', 'Have you eaten yet?', 'Same as ever.'],
  night: ['Late, isn\'t it?', 'Can\'t sleep.', 'Stay in the light.', 'Quiet tonight.'],
  spots: [[22, 21, ['Still no decent card.', 'One more coin for luck.', 'I love this fountain.']], [11, 27, ['Smells good.', 'Save me some.', 'Warm enough for me.']], [13, 30, ['Good clean water.', 'The well is low.']],
    [24, 24, ['Coming along nicely.', 'That is a good crop.', 'Who planted these?']], [46, 16, ['Those sails never stop.', 'Fresh flour soon.']], [62, 20, ['Who was he, anyway?', 'He looks tired.']], [70, 13, ['Nice street, this.', 'Nobody home.']]] };
const FAVOUR = { gold: 80, renown: 20, xp: 0.04,
  asks: [['wheat', 5], ['carrot', 3], ['tomato', 3], ['berry', 3], ['pumpkin', 2], ['lettuce', 3], ['nectarine', 2], ['egg', 2], ['milk', 2], ['wool', 1], ['fish', 2], [M.copper, 3], [M.herb, 3], [M.pine, 3], [M.thinL, 2], [M.bone, 2]],
  gifts: [[M.linenT, 2], [M.herb, 2], [M.copper, 3], [M.pine, 2], [M.fert, 2], [M.salt, 1], [M.bottle, 2], ['feed', 3]],
  ask: [w => `I don't suppose you could spare ${w}? I would make it worth your while.`, w => `I need ${w} and I can't get away today. Could you bring some by?`, w => `You look like someone who has ${w} to hand. Bring it here and I'll see you right.`],
  thanks: ['Oh, perfect! Here, this is for your trouble.', 'You remembered! Take this, I insist.', 'Just what I needed. Fair is fair, take this.'] };
// who is out today and asks for something; everyone is the same all day, however often the world is rebuilt
function favourOf(pr, a) {
  if (!a.favour || !pr) return null;
  const h = Math.abs(hashStr(`${WORLD_SEED}:${a.label}:${dayNo()}`)); if (h % 2) return null;
  const S = pr.favours && pr.favours.day === dayNo() ? pr.favours : (pr.favours = { day: dayNo(), who: {} }), [r, n] = FAVOUR.asks[(h >>> 1) % FAVOUR.asks.length];
  return { r, n, gift: FAVOUR.gifts[(h >>> 5) % FAVOUR.gifts.length], words: `${n} ${matName(r)}`, st: S.who[a.label] || 0, S, h };
}
function favourMark(pr, a) { const F = favourOf(pr, a); return !!F && (F.st === 0 || (F.st === 1 && matHave(pr, F.r) >= F.n)); }
function favourTalk(game, a) {
  const pr = game.profile, F = favourOf(pr, a); if (!F || F.st === 2) return false;
  if (F.st === 0) { F.S.who[a.label] = 1; (F.S.ask = F.S.ask || {})[a.label] = F.words; game.openDialog(a.label, FAVOUR.ask[F.h % FAVOUR.ask.length](F.words), null); game.toast(`Favour: ${F.words} for ${a.label}`, '#ffe9a8'); game.save(); return true; }
  const have = matHave(pr, F.r);
  if (have < F.n) { game.openDialog(a.label, `Still hoping for ${F.words}. You have ${have} so far.`, null); return true; }
  const [gr, gn] = F.gift, gold = FAVOUR.gold * ((a.town || 0) + 1); matGive(pr, F.r, -F.n); matGive(pr, gr, gn); pr.gold = (pr.gold || 0) + gold; F.S.who[a.label] = 2;
  if (a.town != null) tlGain(game, a.town, FAVOUR.renown); game.gainExp(Math.round(expNeed(pr.lv || 1) * FAVOUR.xp));
  game.openDialog(a.label, FAVOUR.thanks[F.h % FAVOUR.thanks.length], null); game.toast(`Favour done: +${gold} G · +${gn} ${matName(gr)}`, '#ffd27a'); game.save(); return true;
}
// where to next: someone's stall or a place in town within reach of home, or just a stroll
function folkPlan(w, n) {
  const ai = n.ai, Z = FOLK_DAY, h = n.home, night = nightK(GAME.profile) > 0.5, near = (x, y) => Math.abs(x - h.x) < Z.range && Math.abs(y - h.y) < Z.range;
  const spots = w.actors.filter(a => a !== n && a.kind === 'npc' && a.ai && a.ai.still && near(a.x, a.y)).map(a => ({ x: a.x + (Math.random() < 0.5 ? -20 : 20), y: a.y + 12, say: Z.shop }));
  if (inTown(h.x)) for (const [x, y, say] of Z.spots) { const X = x * T + 8 + TOWN_OX, Y = y * T + 8 + TOWN_OY; if (near(X, Y)) spots.push({ x: X, y: Y, say }); }
  const to = spots.length && Math.random() < 0.7 ? pick(spots) : { x: h.x + rand(-100, 100), y: h.y + rand(-60, 60), say: Math.random() < 0.4 ? Z.chat : null };
  for (const S of campSpots()) if (Math.hypot(S.fire.x - to.x, S.fire.y - to.y) < 36) to.x = S.fire.x - 40;   // (nobody stands in the campfire)
  ai.tx = to.x + rand(-6, 6); ai.ty = to.y + rand(-4, 4); ai.walk = true; ai.stuck = 0; ai.line = to.say ? pick(night ? Z.night : to.say) : null;
  ai.t = Math.hypot(ai.tx - n.x, ai.ty - n.y) / Z.speed * 1000 + rand(1800, 4000);
}
function folkSay(w, n, s) { const Z = FOLK_DAY; if (!(n.line && n.line.includes('(')) && w.player && dist(n, w.player) < Z.sayNear && w.actors.filter(a => a.say).length < Z.sayMax) n.say = { s, t: Z.sayMs }; }
function drawFolkSay(a, y) {
  const INK = '#2a1a0a', P = pixText(a.say.s, fontPx(8), 700, [INK, INK, INK], null), wd = Math.ceil(P.w) + 12, x = Math.round(a.x - wd / 2), Y = Math.round(y - FOLK_DAY.y);   // (no dark outline: on a pale bubble it smears the letters)
  ctx.save(); ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = INK; ctx.lineWidth = 1; rrect(ctx, x, Y, wd, 14, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.x - 3, Y + 13.5); ctx.lineTo(a.x + 3, Y + 13.5); ctx.lineTo(a.x, Y + 17); ctx.closePath(); ctx.fill(); ctx.restore();
  drawPix(P, a.x, Y + 7, 'center');
}
// THE HOUSES: the East End and each outpost have homes with people in them. Everyone in a town's crowd lives in one (the same one every day),
// and whoever isn't out today is at home: two at most to talk to, with their own favours. A house with everyone out is locked.
function folkDoors(people, spots, town) {
  const houses = spots.map((S, i) => ({ ...S, key: HOMES[(i + (town || 0)) % HOMES.length], in: [] })).filter(H => MAPS[H.key]);
  if (!houses.length) return [];   // (a town with no homes to spare: Duskhollow's village has only its shops, hall and the house for sale)
  people.forEach((who, i) => { if (who.label && who.line && !who.line.includes('(')) { const H = houses[i % houses.length]; if (H.in.length < 2) H.in.push(who); } });
  return houses.map(({ x, y, key, in: [a, b] }) => a ? { x, y, key, role: 'folk', folkTown: town, npc: a.npc, label: a.label, line: a.line, favour: true, guest: b, place: `${a.label}${a.label.endsWith('s') ? "'" : "'s"} House`, sym: '⌂' } : { x, y, key, role: 'folk', empty: true, place: 'Nobody home', sym: '⌂' });
}
function eastDoors() {
  const out = new Set(folkToday(TOWN_CROWD, TOWN_SLOTS.length, n => n.x, 0));
  const people = TOWN_CROWD.map(n => { if (out.has(n)) return {}; const old = !n.label && n.npc !== '100' && HOME_FOLK.find(F => F.npc === n.npc && F.line); return old ? { npc: n.npc, label: old.label, line: old.line } : n; });
  return folkDoors(people, VILLAGE.houses.filter(h => h[0] === 13).map(([, , bx, by]) => ({ x: bx * T + 8 + TOWN_OX, y: by * T + TOWN_OY })), undefined);
}
function outpostDoors() {
  return OUTPOSTS.flatMap(O => { const out = new Set(folkToday(FOLK.outposts[O.i], OUTPOST_OUT, F => F[2], O.i + 1));
    const people = FOLK.outposts[O.i].map(F => out.has(F) ? {} : { npc: F[0], label: F[1], line: F[4] });
    return folkDoors(people, outpostLayout(O.i).houses.filter(H => !H.butcher).map(H => ({ x: O.x0 + H.bx * T + 8, y: O.R.oy * T + H.by * T })), O.i); });
}
// NIGHT IN TOWN: after dark the townsfolk walk to the nearest door and go in, and come out again in the morning. Shopkeepers, Elders and errand-givers
// keep working, and Hearthvale has two people who only come out at night.
function folkNight(w, n) {
  const ai = n.ai, night = nightK(GAME.profile) > 0.5;
  if (ai.nightOnly) { n.away = !night; return false; }
  if (!ai.nightOff) return false;
  if (!night) { n.away = false; ai.bed = null; return false; }
  if (n.away) return true;
  if (ai.still) { n.away = true; n.say = null; return true; }
  if (!ai.bed) { let best = { x: n.home.x, y: n.home.y }, bd = 1e9; for (const d of townDoors()) { const q = Math.hypot(d.x - n.x, d.y - n.y); if (q < bd) { bd = q; best = d; } } ai.bed = { x: best.x, y: best.y + 10, t: bd / FOLK_DAY.speed * 1500 + 1000 }; }
  const B = ai.bed, dx = B.x - n.x, dy = B.y - n.y, d = Math.hypot(dx, dy), x0 = n.x, y0 = n.y, sp = FOLK_DAY.speed * 16 / 1000;
  return { B, dx, dy, d, x0, y0, sp };
}

;
// ==== js/curios.js ====
'use strict';
// THE CURIO COLLECTOR (Hearthvale, the East End square): every odd find with no other use, the scrolls, keys, stones and trophies from the
// Zenonia 2 goods, has a place in their book. Hand in one of each for gold; coins come at milestones, and a full book earns a top-rank card.
const CURIO = { gold: 300, steps: [[5, 3], [10, 5], [20, 10], [30, 15]], last: 30, cardRank: 8 };
let CURIO_LIST = null;
function curioList() {
  if (CURIO_LIST) return CURIO_LIST;
  const mats = new Set(Object.values(MAT)), made = new Set(CRAFT_LIST[0].map(R => R.out)), byName = new Map();
  for (const it of Z2_GOODS) {
    if (GOODS_USE[it.sub] || mats.has(it.idx) || made.has(it.idx) || craftUses(it.idx)) continue;
    const C = byName.get(it.name); if (C) C.ids.push(it.idx); else byName.set(it.name, { name: it.name, tier: it.tier, ids: [it.idx] });
  }
  return CURIO_LIST = [...byName.values()].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
}
const curioHeld = (pr, C) => C.ids.reduce((n, id) => n + ((pr.goods || {})[id] || 0), 0);
const curioDone = (pr, C) => !!(pr.curios && pr.curios[C.name]);
const curioCount = pr => Object.keys(pr.curios || {}).length;
const curioReady = pr => curioList().some(C => !curioDone(pr, C) && curioHeld(pr, C) > 0);
const curioPay = C => CURIO.gold * (C.tier + 1);
const isCurio = idx => curioList().some(C => C.ids.includes(idx));
// what you can hand in comes first
function curioRows(pr) {
  const rank = C => curioDone(pr, C) ? 2 : curioHeld(pr, C) ? 0 : 1;
  return curioList().slice().sort((a, b) => rank(a) - rank(b)).map(C => { const done = curioDone(pr, C), n = curioHeld(pr, C);
    return { C, icon: ITEM2_BASE + C.ids[0], name: done || n ? C.name : '???', sub: done ? 'In the collection' : n ? `You have ${n}. Hand one in` : 'Not found yet', right: done ? '✔' : `${curioPay(C)} G`, rightCol: done ? '#8fffd0' : n ? '#ffd23f' : '#9a917c', dim: !done && !n }; });
}
function curioMenu() { return { type: 'curio', cur: 0, scroll: 0 }; }
function updateCurio(game, m) {
  const pr = game.profile, rows = curioRows(pr), nav = panelNav(m, rows.length, 0), r = rows[m.cur]; if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return; const C = r.C;
  // I4 (batch 5): opened from the Journal's CURIOS tab it is the record only; curios are handed in to the collector in person
  if (m.jnlView && !curioDone(pr, C)) { game.toast(curioHeld(pr, C) ? 'Hand it in to the Curio Collector in town' : 'Find one out in the world first', '#c9c1a8'); return; }
  if (curioDone(pr, C)) { game.toast('That one is already in the collection', '#c9c1a8'); return; }
  const id = C.ids.find(i => (pr.goods || {})[i] > 0); if (id == null) { game.toast('Find one out in the world first', '#c9c1a8'); return; }
  matGive(pr, id, -1); (pr.curios = pr.curios || {})[C.name] = 1; const gold = curioPay(C); pr.gold = (pr.gold || 0) + gold; game.toast(`Collected ${C.name}: +${gold} G`, '#ffd27a');
  const n = curioCount(pr), step = CURIO.steps.find(s => s[0] === n);
  if (step) { pr.coins = (pr.coins || 0) + step[1]; game.toast(`${n} curios! +${step[1]} coins`, '#ffd27a'); }
  if (n === curioList().length) { pr.coins = (pr.coins || 0) + CURIO.last; game.pickup({ kind: 'card', item: makeCard(pick(ZONES[3].mobs.filter(s => D.monsters[s])), CURIO.cardRank) }); game.toast(`The book is full! +${CURIO.last} coins and a rare card`, '#ffd23f'); }
  game.save();
}
function drawCurio(game, m, now) {
  const pr = game.profile, n = curioCount(pr), all = curioList().length, step = CURIO.steps.find(s => s[0] > n);
  panelMenu(m, { title: `CURIOS  ${n} / ${all}`, rows: curioRows(pr), gold: pr.gold || 0, info: step ? `Next: ${step[0]} curios for ${step[1]} coins` : n < all ? 'Fill the book for a rare card' : 'The book is full. Thank you, hunter', keys: m.jnlView ? '↑↓ choose · hand curios in to the Curio Collector in town · Esc close' : '↑↓ choose · Enter hand in · Esc close' }, now);
}

;
// ==== js/farmboard.js ====
'use strict';
// THE FARM BOARD: the same iron frame and slate pages as the partner screens. The left page is your farm at a glance (level, XP, the watering can, the Blessing);
// the right page has three tabs: FARM (today's order and the next plot), SKILLS (what your Farm Points buy) and BUILD (the farmyard).
const FB = { fieldRows: [['wheat', 'wheat', 'carrot'], ['tomato', 'berry', 'lettuce'], ['pumpkin', 'carrot', 'wheat']], theme: '#4a9a58', tabs: ['FARM', 'SKILLS', 'BUILD', 'VEHICLES'], tabCol: ['#ffd27a', '#b8ff8a', '#8fd8ff', '#ff9a7a'], tile: { w: 165, h: 34, gap: 3 } };
// (2026-11-20, the user: "vehicle tab doesnt fit in farm board": the partner screens' PU_TAB is spaced for three tabs, so the
// fourth ran past the frame; the Farm Board spreads its four evenly over the right page)
const FB_TAB = i => { const n = FB.tabs.length, w = (PU_R.w - 8) / n - 4; return { x: PU_R.x + 4 + i * (w + 4), y: PU.y - 19, w, h: 19 }; };
const FARM_KEYS = Object.keys(FARM_SKILLS);
function farmMenu(town = null) { return { type: 'farm', tab: 0, cur: 0, town }; }
const fbCount = m => m.tab === 0 ? 2 : m.tab === 1 ? FARM_KEYS.length : m.tab === 3 ? VEHICLE_MODELS.length : YARD_KEYS.length;   // (VEHICLES: vehicles.js)
const fbFarmCard = i => i ? { x: PU_R.x + 12, y: PU_R.y + 172, w: PU_R.w - 24, h: 66 } : { x: PU_R.x + 12, y: PU_R.y + 34, w: PU_R.w - 24, h: 130 };
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): eight farming skills in four rows, then the
// two HOME skills (FARM_SKILLS[k].home, listed last) on their own row under a HOME heading, then the Now / Next box
const fbSkill = i => { const home = !!FARM_SKILLS[FARM_KEYS[i]].home, j = home ? i - FARM_KEYS.findIndex(k => FARM_SKILLS[k].home) : i;
  return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: home ? PU_R.y + 187 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap) : PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; };
// Auto Seed's KEEP 1 switch (free, any level): a small chip on its tile; K also flips it while Auto Seed is chosen
const fbKeep = () => { const R = fbSkill(FARM_KEYS.indexOf('seed')); return { x: R.x + R.w - 52, y: R.y + R.h - 13, w: 48, h: 10 }; };
function fbKeepToggle(game) {
  const F = farmer(game.profile); F.keepSeed = !F.keepSeed; game.save();
  game.toast(F.keepSeed ? 'Auto Seed keeps your last seed of each kind' : 'Auto Seed may use your last seed', '#b8ff8a');
}
const fbYard = i => ({ x: PU_R.x + 12, y: PU_R.y + 36 + i * 58, w: PU_R.w - 24, h: 52 });
const fbRect = (m, i) => m.tab === 0 ? fbFarmCard(i) : m.tab === 1 ? fbSkill(i) : m.tab === 3 ? vehRow(i) : fbYard(i);
function fbAct(game, m) {
  const pr = game.profile, F = farmer(pr);
  if (m.tab === 0) { if (m.cur === 0) deliverOrder(game); else plotBuy(game, m.town ?? null); return; }
  if (m.tab === 2) { yardBuild(game, YARD_KEYS[m.cur]); return; }
  if (m.tab === 3) { vehAct(game, m); return; }
  const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], cost = farmSkCost(key, F.sk[key]);
  if (F.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  if (F.pts <= 0) { game.toast('No farming points — farm more to reach the next Farm Level', '#ff8a8a'); return; }
  if (F.pts < cost) { game.toast(`${S.name} needs ${cost} Farm Points — you have ${F.pts}`, '#ff8a8a'); return; }
  // growth so far counts at the old speed
  if (key === 'thumb') for (const P of farmOf(pr)) if (P && P.crop) settlePlot(P, pr);
  F.pts -= cost; F.sk[key]++; if (key === 'can') F.water++;
  if (key === 'sprink') F.sprinkAt = 0;
  if (key === 'hound') adoptPet(game);   // the dog arrives at once
  game.save(); game.toast(`${S.name} → ${F.sk[key]} · ${S.desc(F.sk[key])}`, '#b8ff8a');
}
function updateFarmMenu(game, m) {
  const k = navInput(), tabTo = t => { m.tab = (t + FB.tabs.length) % FB.tabs.length; m.cur = 0; }; if (k.back) { game.closeMenu(); return; }
  if (hit('Tab') || hit('KeyE')) tabTo(m.tab + 1); if (hit('KeyQ')) tabTo(m.tab - 1); FB.tabs.forEach((_, i) => { const B = FB_TAB(i); if (clicked(B.x, PU.y - 19, B.w, 20)) tabTo(i); });
  const n = fbCount(m), cols = m.tab === 1 ? 2 : 1;
  if (k.u) m.cur = (m.cur + n - cols) % n; if (k.d) m.cur = (m.cur + cols) % n; if (cols > 1 && k.l) m.cur = (m.cur + n - 1) % n; if (cols > 1 && k.r) m.cur = (m.cur + 1) % n;
  for (let i = 0; i < n; i++) { const R = fbRect(m, i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (m.tab === 3) vehCustom(game, m, k);   // paint and tint (vehicles.js)
  if (m.tab === 1) { const K = fbKeep(); if (clicked(K.x, K.y, K.w, K.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyK'))) { fbKeepToggle(game); return; } }
  if (k.ok) fbAct(game, m);
}
// a framed card, gold-edged when it is the one chosen
function fbCard(R, sel, lit) {
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, sel ? '#3f5a48' : '#34405a'); g.addColorStop(0.55, sel ? '#27382e' : '#3c2819'); g.addColorStop(1, '#1f140d'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
  ctx.save(); rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.clip(); ctx.fillStyle = lit || '#563924'; ctx.fillRect(R.x, R.y, 3, R.h); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(R.x, R.y, R.w, 1.5); ctx.restore();
  ctx.strokeStyle = sel ? '#ffd860' : goldFrameGrad(R.y, R.h); ctx.lineWidth = sel ? 1.5 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
}
function fbSocket(x, y, r, col, lit) { puSocket(x, y, r, '', col, lit, false); }
function fbChip(x, y, w, ic, v, col) { ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, x, y, w, 17, 3); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 16.2, 3); ctx.stroke(); if (typeof ic === 'number') iconCentered('items', ic, x + 10, y + 8.5, 12); else text(ic, x + 10, y + 8.5, col, 8); petInk(v, x + 20, y + 8.5, col, 8.5, 'left'); }
function drawFarmMenu(game, m, now) {
  const pr = game.profile, F = farmer(pr), sh = puShades({ col: FB.theme }), need = farmXpNeed(F.lv), cap = canCap(pr), town = m.town == null ? 'HEARTHVALE' : OUTPOST_TOWNS[m.town].name.toUpperCase();
  ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(0, 0, VW, VH); goldTitle('FARM BOARD', VW / 2, 12, 15, now);
  FB.tabs.forEach((t, i) => {
    const B = FB_TAB(i), on = m.tab === i, ty = PU.y - (on ? 19 : 15), c = FB.tabCol[i];
    ctx.save(); ctx.shadowColor = on ? hexA(c, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES; const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#4a5670' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f'); ctx.fillStyle = tg; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? c : mixCol(c, '#000000', 0.45); ctx.fillRect(B.x + 3, ty + 2, B.w - 6, on ? 2.4 : 1.6); ctx.strokeStyle = on ? '#ffd860' : '#5a6478'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
    text(i === 1 && F.pts ? `SKILLS (${F.pts})` : t, B.x + B.w / 2, ty + 10, on ? '#ffffff' : '#9aa4b8', 8);
  });
  drawIronFrame(PU, sh.plate[0], sh.plate[1]); drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  const hg = ctx.createLinearGradient(242, 0, 250, 0); hg.addColorStop(0, '#563924'); hg.addColorStop(0.5, '#9aa4b8'); hg.addColorStop(1, '#563924'); ctx.fillStyle = hg; ctx.fillRect(243, PU_L.y + 2, 6, PU_L.h - 4);
  if (m.tab === 3) { drawVehicleTab(game, m, now); return; }   // the garage (vehicles.js)
  // left page: a little field under the sky, with the Farm Level on a gold medal
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 112 }, cx = PU_L.x + PU_L.w / 2, my = A.y + 46;
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const sky = ctx.createLinearGradient(0, A.y, 0, A.y + A.h); sky.addColorStop(0, '#6ab8e0'); sky.addColorStop(0.62, '#d8eeb0'); sky.addColorStop(0.64, '#5aa048'); sky.addColorStop(1, '#2a5a2a'); ctx.fillStyle = sky; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.fillStyle = 'rgba(255,240,170,0.9)'; ctx.beginPath(); ctx.arc(A.x + 30, A.y + 24, 9, 0, Math.PI * 2); ctx.fill();
  // (2026-11-20, the user: "i dont know what those are change it to something that represents farming": the little coloured
  // bars are now the game's own crop icons, three rows of them growing in furrows of tilled soil, nodding in the breeze)
  { const rows = FB.fieldRows, n = 8, step = (A.w - 8) / n;
    for (let r = 0; r < rows.length; r++) {
      const y = A.y + 80 + r * 12; ctx.fillStyle = '#5a3a1e'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 4); ctx.fillStyle = '#7a5230'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < n; i++) { const crop = rows[r][i % rows[r].length], bob = Math.round(Math.sin(now / 800 + i * 0.9 + r * 1.7)); if (ITEMS[crop]) iconCentered('items', itemIcon(crop), A.x + 4 + step * (i + 0.5) + (r % 2) * step * 0.25, y - 1 + bob, 13); }
      ctx.restore();
    } }
  ctx.restore(); ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.6, A.y + 0.6, A.w - 1.2, A.h - 1.2, 5); ctx.stroke();
  ctx.fillStyle = 'rgba(22,15,9,0.92)'; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#422c1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, my, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8fffb0'; ctx.beginPath(); ctx.arc(cx, my, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, F.xp / need)); ctx.stroke(); ctx.strokeStyle = goldFrameGrad(my - 30, 60); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.stroke();
  petInk('FARM LV', cx, my - 11, '#9aa4b8', 7, 'center', false); goldTitle(String(F.lv), cx, my + 6, 18, now);
  const Nm = { x: PU_L.x + 14, y: PU_L.y + 124, w: PU_L.w - 28, h: 20 }, ng = ctx.createLinearGradient(0, Nm.y, 0, Nm.y + Nm.h); ng.addColorStop(0, '#3a2a14'); ng.addColorStop(1, '#17100a'); ctx.fillStyle = ng; rrect(ctx, Nm.x, Nm.y, Nm.w, Nm.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Nm.y, Nm.h); ctx.lineWidth = 1; rrect(ctx, Nm.x + 0.5, Nm.y + 0.5, Nm.w - 1, Nm.h - 1, 4); ctx.stroke(); goldTitle(`${town} FARM`, cx, Nm.y + 10, 9.5, now);
  const bx = PU_L.x + 12, bw = PU_L.w - 24; puBar(bx, PU_L.y + 150, bw, F.xp / need, '#8fffb0', '★', `Farm XP ${F.xp} / ${need}`); puBar(bx, PU_L.y + 165, bw, F.water / cap, '#58b8e8', '💧', `Watering can ${F.water} / ${cap}`);
  fbChip(bx, PU_L.y + 182, bw, '✦', F.pts ? `${F.pts} Farm Point${F.pts === 1 ? '' : 's'} to spend` : 'No Farm Points right now', F.pts ? '#8fffb0' : '#9aa4b8');
  const bless = blessingText(F.lv).split(': ')[1] || ''; ctx.fillStyle = 'rgba(70,50,12,0.5)'; rrect(ctx, bx, PU_L.y + 203, bw, 36, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(PU_L.y + 203, 36); ctx.lineWidth = 0.9; rrect(ctx, bx + 0.5, PU_L.y + 203.5, bw - 1, 35, 4); ctx.stroke();
  petInk("Farmer's Blessing", cx, PU_L.y + 214, '#ffd27a', 8, 'center'); petInk(bless, cx, PU_L.y + 229, '#f0e6d2', 8, 'center', false);
  // the field at a glance (Hearthvale's plots and any outpost fields you own): ripe, dry and growing, with the Full Field bonus
  let rp = 0, dr = 0, gr = 0; (pr.farm || []).forEach(P => { if (!P || !P.crop) return; if (plotProgress(P, pr) >= 1) rp++; else if (plotWet(P)) gr++; else dr++; });
  if (rp + dr + gr) petInk(`Field: ${rp} ripe · ${dr} dry · ${gr} growing${fullField(pr) ? ' · Full Field +30%' : ''}`, cx, PU_L.y + 250, dr ? '#ffd27a' : rp ? '#8fffb0' : '#c8e8a0', 7.5, 'center', false);
  else petInk(fullField(pr) ? 'FULL FIELD: +30% growth' : 'Plant 15 plots for a Full Field bonus', cx, PU_L.y + 250, fullField(pr) ? '#8fffb0' : '#b8ae96', 7.5, 'center', false);
  petInk('Tab: next page · Esc: close', cx, PU_L.y + PU_L.h - 12, '#9aa4b8', 7.5, 'center', false);
  // right page
  const O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0, ready = have >= O.n, midR = PU_R.x + PU_R.w / 2;
  if (m.tab === 0) {
    partnerHeading("TODAY'S ORDER", PU_R.y + 18, now);
    const C = fbFarmCard(0); fbCard(C, m.cur === 0, ready ? '#8fffb0' : '#ffb060'); fbSocket(C.x + 40, C.y + 44, 28, ready ? '#8fffb0' : '#ffd27a', true); iconCentered('items', itemIcon(O.crop), C.x + 40, C.y + 44, 34);
    goldTitle(`${O.n} × ${ITEMS[O.crop].name.toUpperCase()}`, C.x + 196, C.y + 18, 12, now); puBar(C.x + 82, C.y + 32, C.w - 96, have / O.n, ready ? '#8fffb0' : '#ffb060', '✓', `You have ${have} of ${O.n}`);
    fbChip(C.x + 82, C.y + 50, 80, 200021, `${O.gold} G`, '#ffd23f'); fbChip(C.x + 166, C.y + 50, 62, '●', `${O.coins} coin${O.coins > 1 ? 's' : ''}`, '#ffe08a'); fbChip(C.x + 232, C.y + 50, 84, '★', `${O.xp} Farm XP`, '#8fffb0');
    popupButton({ x: C.x + C.w / 2 - 80, y: C.y + 98, w: 160, h: 22, label: ready ? 'DELIVER [Enter]' : `NEED ${O.n - have} MORE`, primary: ready, col: '#ffc07a' }, now);
    const P = plotRow(pr, m.town ?? null), D = fbFarmCard(1); fbCard(D, m.cur === 1, '#ffd27a'); fbSocket(D.x + 32, D.y + 33, 20, '#ffd27a', true); if (P.draw) P.draw(D.x + 32, D.y + 33); else if (P.icon != null) iconCentered('items', P.icon, D.x + 32, D.y + 33, 26);
    petInk(P.name, D.x + 60, D.y + 20, P.col || '#f0e6d2', 9.5, 'left'); petInk(P.sub || '', D.x + 60, D.y + 38, '#c8d0e0', 8, 'left', false); if (P.right) text(P.right, D.x + D.w - 12, D.y + 20, P.rightCol || '#ffd23f', 10, 'right');
    petInk(typeof marketCrop === 'function' ? `Market today: ${ITEMS[marketCrop()].name} sells for double at the Grocer` : 'Plant, water, harvest and tend animals for Farm XP', midR, PU_R.y + 256, typeof marketCrop === 'function' ? '#ffd27a' : '#9aa4b8', 7.5, 'center', false);
  } else if (m.tab === 1) {
    partnerHeading('FARM SKILLS', PU_R.y + 13, now);
    { const hy = PU_R.y + 180, hw = textW('HOME', 8) / 2 + 10; ctx.fillStyle = '#7a5a34'; ctx.fillRect(PU_R.x + 16, hy, midR - hw - PU_R.x - 16, 1); ctx.fillRect(midR + hw, hy, PU_R.x + PU_R.w - 16 - midR - hw, 1); petInk('HOME', midR, hy, '#ffd27a', 8, 'center'); }
    FARM_KEYS.forEach((k, i) => {
      const S = FARM_SKILLS[k], l = F.sk[k], R = fbSkill(i), max = l >= S.max, on = m.cur === i, cost = farmSkCost(k, l), cy = R.y + R.h / 2;
      fbCard(R, on, max ? '#ffd23f' : l ? '#8fffb0' : '#563924'); fbSocket(R.x + 19, cy, 13, max ? '#ffd23f' : '#8fffb0', l > 0);
      if (S.npc) npcRow(S.npc)(R.x + 19, cy); else iconCentered('items', homeIcon(S.icon), R.x + 19, cy, 16);
      petInk(S.name, R.x + 38, R.y + 10, on ? '#ffffff' : '#e0e6f0', 8.5, 'left');
      const w = Math.min(10, (R.w - 50) / S.max - 2); for (let p = 0; p < S.max; p++) { ctx.fillStyle = p < l ? (max ? '#ffd23f' : '#8fffb0') : 'rgba(0,0,0,0.55)'; ctx.fillRect(R.x + 38 + p * (w + 2), R.y + 20, w, 6); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.5; ctx.strokeRect(R.x + 38.25 + p * (w + 2), R.y + 20.25, w - 0.5, 5.5); }
      if (!max) { const ok = F.pts >= cost; ctx.fillStyle = ok ? '#2a6a3a' : 'rgba(0,0,0,0.5)'; rrect(ctx, R.x + R.w - 27, R.y + 4, 23, 11, 3); ctx.fill(); text(`${cost} pt`, R.x + R.w - 15.5, R.y + 9.5, ok ? '#d8ffd8' : '#9aa4b8', 7); }
      if (k === 'seed') { const K = fbKeep(), kon = !!F.keepSeed; ctx.fillStyle = kon ? '#24505e' : 'rgba(0,0,0,0.55)'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill(); ctx.strokeStyle = kon ? '#8fd8ff' : '#563924'; ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.4, K.y + 0.4, K.w - 0.8, K.h - 0.8, 3); ctx.stroke(); text(`KEEP 1 ${kon ? 'ON' : 'OFF'}`, K.x + K.w / 2, K.y + K.h / 2 + 0.5, kon ? '#d8f4ff' : '#b8ae96', 7); }
    });
    const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], l = F.sk[key], max = l >= S.max, cost = farmSkCost(key, l), X = PU_R.x + 12, Y = PU_R.y + 226, W = PU_R.w - 24;
    ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, X, Y, W, 41, 5); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, X + 0.5, Y + 0.5, W - 1, 40, 5); ctx.stroke();
    const how = max ? 'Fully learned' : F.pts >= cost ? `Enter: spend ${cost} point${cost > 1 ? 's' : ''}` : `Needs ${cost} Farm Point${cost > 1 ? 's' : ''}: level up your farm`;
    petInk(`Now: ${S.desc(l)}`.slice(0, 66), X + 7, Y + 11, '#d8d8e0', 7, 'left', false); if (!max) petInk(`Next: ${S.desc(l + 1)}`.slice(0, 66), X + 7, Y + 23, '#8fffb0', 7, 'left', false);
    petInk(key === 'seed' ? `${how} · K: keep last seed ${F.keepSeed ? 'ON' : 'OFF'}` : how, X + 7, Y + 34, '#9aa4b8', 7, 'left', false);
  } else {
    partnerHeading('THE FARMYARD', PU_R.y + 18, now);
    yardRows(pr).forEach((r, i) => {
      const R = fbYard(i), id = YARD_KEYS[i], has = built(pr, id), B = YARD.builds[id], can = F.lv >= B.lv && (pr.gold || 0) >= B.gold; fbCard(R, m.cur === i, has ? '#ffd23f' : can ? '#8fffb0' : '#563924'); fbSocket(R.x + 28, R.y + R.h / 2, 19, has ? '#ffd23f' : '#8fd8ff', has); r.draw(R.x + 28, R.y + R.h / 2);
      petInk(B.name, R.x + 56, R.y + 16, m.cur === i ? '#ffffff' : '#e0e6f0', 10, 'left'); petInk(B.desc, R.x + 56, R.y + 29, '#c8d0e0', 7.5, 'left', false); petInk(has ? 'Standing on your farm' : `Needs Farm Level ${B.lv}`, R.x + 56, R.y + 41, has ? '#ffd23f' : F.lv >= B.lv ? '#8fffb0' : '#ff9a8a', 7.5, 'left', false); text(r.right, R.x + R.w - 12, R.y + R.h / 2, r.rightCol, 10, 'right');
    });
  }
}

;
// ==== js/relichall.js ====
'use strict';
// THE RELIC HALL'S TWO RITES. RESONANCE: relics of one type on the pedestals power each other: 2, 4 and 6 of a type each give a stronger passive, and six
// different types give Harmony. Pedestals that match are joined to the circle by lines of light, and the circle takes their colour.
// THE RITUAL: stand on the circle and offer three spare relics (none on a pedestal). They fuse into one relic a rank above their average, of the type most of them were.
const RESO = { steps: [[2, 1], [4, 3], [6, 5]],
  types: { atk: { name: 'Ember Resonance', id: 'brutal', col: '#ff7a3a' }, def: { name: 'Titan Resonance', id: 'hide', col: '#b8c8ff' }, hp: { name: 'Bloom Resonance', id: 'regen', col: '#7aea8a' }, mp: { name: 'Prism Resonance', id: 'mana', col: '#6ac8ff' }, spd: { name: 'Feather Resonance', id: 'swift', col: '#8fffd0' }, crit: { name: 'Eye Resonance', id: 'crit', col: '#ffd23f' } },
  harmony: { name: 'Harmony', id: 'barrier', col: '#ffffff', tier: 3 } };
const RITE = { need: 3, mul: { guardian: 2.2, hole: 1.6 }, forge: 1700, reveal: 700, r: 34, col: '#ffd27a' };
const relicOn = pr => (pr.pedestals || []).map(id => id && (pr.relics || []).find(x => x.uid === id)).filter(Boolean);
function resonanceOf(pr) {
  const n = {}, on = relicOn(pr); for (const r of on) n[r.type] = (n[r.type] || 0) + 1;
  const out = [];
  for (const t in n) { const step = RESO.steps.filter(s => n[t] >= s[0]).pop(); if (step) out.push({ type: t, n: n[t], tier: step[1], ...RESO.types[t] }); }
  if (Object.keys(n).length >= PEDESTALS) out.push({ type: 'all', n: PEDESTALS, tier: RESO.harmony.tier, ...RESO.harmony });
  return out.sort((a, b) => b.n - a.n);
}
const relicPassives = pr => resonanceOf(pr).map(R => ({ id: R.id, tier: R.tier, mul: 1, trait: null }));
const resoText = R => `${PASSIVES[R.id].name} ${PASSIVES[R.id].fmt(passiveValue(R.id, R.tier))}`;
// what three relics become
function riteResult(list) {
  const n = {}; for (const r of list) n[r.type] = (n[r.type] || 0) + 1;
  const type = Object.keys(n).sort((a, b) => n[b] - n[a])[0], tier = Math.min(9, Math.floor(list.reduce((s, r) => s + r.tier, 0) / list.length) + 1), mul = Math.max(1, ...list.map(r => RITE.mul[r.src] || 1)), R = RELIC_TYPES[type];
  return { type, tier, val: Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10), src: mul > 1.6 ? 'guardian' : mul > 1 ? 'hole' : 'rite', name: `Forged ${R.name}`, icon: homeIcon(R.icon) };
}
const riteSpare = pr => { const on = new Set((pr.pedestals || []).filter(Boolean)); return (pr.relics || []).filter(r => !on.has(r.uid)).sort((a, b) => a.tier - b.tier); };
function riteMenu() { return { type: 'ritual', cur: 0, scroll: 0, sel: [], t: 0, st: 'pick' }; }
function riteRows(pr, m) {
  const ready = m.sel.length === RITE.need, res = ready && riteResult(riteSpare(pr).filter(r => m.sel.includes(r.uid)));
  const rows = [{ begin: true, icon: homeIcon(22), name: ready ? 'BEGIN THE RITUAL' : `Choose ${RITE.need - m.sel.length} more relic${RITE.need - m.sel.length === 1 ? '' : 's'}`, sub: ready ? `Becomes ${res.name}: ${RELIC_TYPES[res.type].fmt(res.val)} · rank ${RANKS[res.tier]}` : 'The three relics are used up', col: ready ? '#ffd23f' : '#9aa4b8', dim: !ready }];
  for (const r of riteSpare(pr)) rows.push({ ref: r, icon: r.icon, name: r.name, sub: relicLine(r), col: rankColor(r.tier), right: m.sel.includes(r.uid) ? '✔' : '', rightCol: '#8fffb0' });
  return rows;
}
function updateRitual(game, m, dt) {
  const pr = game.profile;
  if (m.st === 'forge') { m.t += dt; if (m.t >= RITE.forge) { m.st = 'done'; m.t = 0; } return; }
  if (m.st === 'done') { m.t += dt; if (m.t > 300 && (hit('Enter', 'Space', 'Escape') || mouse.click)) { m.st = 'pick'; m.sel = []; m.cur = 0; m.scroll = 0; m.got = null; } return; }
  const rows = riteRows(pr, m), nav = panelNav(m, rows.length, 0), r = rows[m.cur]; if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (r.begin) {
    if (m.sel.length < RITE.need) { game.toast(`The circle needs ${RITE.need} spare relics`, '#c9c1a8'); return; }
    const list = riteSpare(pr).filter(x => m.sel.includes(x.uid)), made = { uid: uid(), ...riteResult(list) };
    m.gone = list; pr.relics = pr.relics.filter(x => !m.sel.includes(x.uid)); pr.relics.push(made); m.got = made; m.st = 'forge'; m.t = 0; game.toast(`The Ritual made ${made.name}: ${RELIC_TYPES[made.type].fmt(made.val)}`, RITE.col); game.save(); return;
  }
  const u = r.ref.uid, i = m.sel.indexOf(u); if (i >= 0) m.sel.splice(i, 1); else if (m.sel.length < RITE.need) m.sel.push(u); else game.toast('Three is all the circle takes', '#c9c1a8');
}
function drawRitual(game, m, now) {
  const pr = game.profile, cx = VW / 2, cy = VH / 2 - 10;
  if (m.st === 'pick') { panelMenu(m, { title: 'THE RITUAL', rows: riteRows(pr, m), empty: 'No spare relics', info: `Offer ${RITE.need} spare relics. They fuse into one a rank above their average.`, keys: '↑↓ choose · Enter offer · Esc close' }, now); return; }
  ctx.fillStyle = 'rgba(4,3,10,0.9)'; ctx.fillRect(0, 0, VW, VH);
  const k = m.st === 'forge' ? m.t / RITE.forge : 1, spin = now / 500;
  ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120 + k * 60); g.addColorStop(0, hexA(RITE.col, 0.25 + k * 0.5)); g.addColorStop(1, hexA(RITE.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(RITE.col, 0.8); ctx.lineWidth = 1.4; for (const r of [100, 84]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.rotate(spin / 3); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 84) : ctx.moveTo(84, 0); } ctx.stroke(); ctx.restore();
  if (m.st === 'forge') {
    (m.gone || []).forEach((r, i) => { const a = i / RITE.need * Math.PI * 2 + spin * (1 + k * 3), d = 84 * (1 - k * k); iconCentered('items', r.icon, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 20 * (1 - k * 0.5)); });
    if (k > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(k - 0.85) / 0.15})`; ctx.fillRect(0, 0, VW, VH); }
    goldTitle('THE CIRCLE TAKES THEM', cx, 40, 13, now); return;
  }
  const r = m.got, a = Math.min(1, m.t / RITE.reveal); ctx.save(); ctx.globalAlpha = a; iconCentered('items', r.icon, cx, cy + Math.sin(now / 400) * 3, 44 + (1 - a) * 30); ctx.restore();
  goldTitle(r.name.toUpperCase(), cx, cy + 66, 13, now); text(`${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`, cx, cy + 84, rankColor(r.tier, now), 9); petInk('Enter: continue', cx, cy + 104, '#9aa4b8', 8, 'center', false);
}
// the hall: lines of light from matching pedestals to the circle, and the circle in their colour
function drawResoLines(o, pr, now) {
  const w = GAME.world, R = resonanceOf(pr); if (!w || !w.homeFeats || !R.length) return null;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of w.homeFeats) {
    if (f.kind !== 'pedestal') continue; const id = (pr.pedestals || [])[f.i], r = id && pr.relics.find(x => x.uid === id), res = r && R.find(q => q.type === r.type || q.type === 'all'); if (!res) continue;
    const x0 = f.x, y0 = f.y - 2, k = (now / 1300 + f.i * 0.17) % 1; ctx.strokeStyle = hexA(res.col, 0.34 + 0.16 * Math.sin(now / 300 + f.i)); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(o.x, o.y); ctx.stroke();
    ctx.fillStyle = hexA(res.col, 0.95); ctx.fillRect(x0 + (o.x - x0) * k - 1.5, y0 + (o.y - y0) * k - 1.5, 3, 3);
  }
  ctx.restore(); return R[0].col;
}
const nearRite = (w, p) => { const o = (w.homeFeats || []).find(f => f.kind === 'sigil'); return o && Math.hypot(p.x - o.x, (p.y - o.y) * 1.4) < RITE.r ? o : null; };
function drawRelicHud(game, now) {
  const w = game.world, pr = game.profile; if (!w || !w.hall || w.doorRoom || game.menu) return;
  const X = VW - 150, Y = 96, W = 144, bonus = relicStats(pr), stats = Object.keys(bonus), R = resonanceOf(pr), H = 36 + stats.length * 11 + (R.length ? 13 + R.length * 21 : 22);
  ctx.fillStyle = 'rgba(28,18,12,0.9)'; rrect(ctx, X, Y, W, H, 5); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Y, H); ctx.lineWidth = 1; rrect(ctx, X + 0.5, Y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  goldTitle('THE HALL GIVES', X + W / 2, Y + 11, 9, now); let y = Y + 26;
  if (!stats.length) { petInk('Set a relic on a pedestal', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); y += 11; }
  for (const k of stats) { petInk(RELIC_TYPES[k].fmt(bonus[k]), X + 9, y, '#f0e6d2', 8, 'left'); y += 11; }
  y += 2; ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(X + 8, y - 3, W - 16, 1); y += 6;
  if (!R.length) { petInk('Match 2 relics of a type', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); petInk('for Resonance', X + W / 2, y + 10, '#9aa4b8', 7.5, 'center', false); }
  for (const r of R) { petInk(`${r.name}${r.type === 'all' ? '' : ` ${r.n}/${PEDESTALS}`}`, X + 9, y, r.col, 7.5, 'left'); petInk(resoText(r).slice(0, 32), X + 9, y + 10, '#d8d8e0', 7, 'left', false); y += 21; }
}

;
// ==== js/bondcards.js ====
'use strict';
// BOND CARDS: cards only a partner can hold. Three come with every partner, and every partner level brings a new one, 99 in all. Up to six are active at once and the
// partner casts those on their own. Each of the 99 is its own pairing of what it does (BOND_MAIN) with what comes with it (BOND_RIDER), and later cards hit harder.
// Bond Cards are their own thing: normal cards never go near them. MERGING feeds one Bond Card to another to rank it up, stronger and quicker each rank; the one fed is gone for good
// (P.bond = { on, rank, xp, gone }; what you own follows the level).
const BOND = { slots: 6, gap: 1100, maxRank: 9, near: 170, rows: 5 };
const bondFoes = (w, a, r) => w.actors.filter(m => m.kind === 'monster' && !m.ally && !m.dead && Math.hypot(m.x - a.x, m.y - a.y) < r);
const bondParty = (w, a) => w.actors.filter(q => !q.dead && (q === a.owner || (q.ally && q.owner === a.owner)) && Math.hypot(q.x - a.x, q.y - a.y) < 140);
const bondHit = (w, a, m, k, el) => dealDamage(w, a, m, { base: a.atk * k, spell: true, el: el || 'holy' });
function bondBuff(q, id, key, val, ms, label, col) {
  if (!q.passives) return; q.sup = (q.sup || []).filter(b => { if (b.id !== id) return true; q.passives[b.k] -= b.v; return false; });
  const add = Math.min(val, Math.max(0, PASSIVES[key].cap - (q.passives[key] || 0))); q.passives[key] = (q.passives[key] || 0) + add; q.sup.push({ id, k: key, v: add, t: ms, max: ms, label, stat: `+${Math.round(add)}%`, col });
}
// what a card does: when: does the fight call for it; run: do it. pow grows with the card's level and rank
const BOND_MAIN = [
  { key: 'burst', word: 'Burst', icon: 1060, cd: 11000, text: p => `Hits every monster around them for ${Math.round(140 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondFoes(w, a, 90).forEach(m => bondHit(w, a, m, 1.4 * p, c.el)) },
  { key: 'lance', word: 'Lance', icon: 1001, cd: 8000, text: p => `Strikes one monster for ${Math.round(260 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondHit(w, a, F[0], 2.6 * p, c.el) },
  { key: 'rain', word: 'Rain', icon: 1044, cd: 10000, text: p => `Hits three monsters for ${Math.round(120 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => F.slice(0, 3).forEach(m => bondHit(w, a, m, 1.2 * p, c.el)) },
  { key: 'cry', word: 'Cry', icon: 1018, cd: 22000, text: p => `Turns every monster on them for ${Math.round(5 * p)} s`, when: (w, a, F) => F.length > 1, run: (w, a, p) => bondFoes(w, a, 220).forEach(m => { m.tauntBy = a; m.tauntT = 5000 * p; }) },
  { key: 'ward', word: 'Ward', icon: 1033, cd: 20000, text: p => `Shields the party for ${Math.round(14 * p)}% max HP`, when: (w, a, F) => F.length, run: (w, a, p) => bondParty(w, a).forEach(q => { q.shield = Math.max(q.shield || 0, Math.round(q.maxHp * 0.14 * p)); }) },
  { key: 'mend', word: 'Light', icon: 1069, cd: 15000, text: p => `Heals the party ${Math.round(12 * p)}% HP`, when: (w, a) => bondParty(w, a).some(q => q.hp < q.maxHp * 0.7), run: (w, a, p) => bondParty(w, a).forEach(q => heal(w, q, q.maxHp * 0.12 * p)) },
  { key: 'anthem', word: 'Anthem', icon: 1046, cd: 24000, text: p => `Party +${Math.round(15 * p)}% damage for 10 s`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondParty(w, a).forEach(q => bondBuff(q, c.id, 'brutal', 15 * p, 10000, c.name, c.col)) },
  { key: 'tempo', word: 'Tempo', icon: 1074, cd: 24000, text: p => `Party +${Math.round(15 * p)}% attack speed for 10 s`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondParty(w, a).forEach(q => bondBuff(q, c.id, 'frenzy', 15 * p, 10000, c.name, c.col)) },
  { key: 'bulwark', word: 'Bulwark', icon: 1063, cd: 26000, text: p => `Takes ${Math.round(20 * p)}% less damage for 12 s`, when: (w, a, F) => F.length && a.hp < a.maxHp * 0.85, run: (w, a, p, F, c) => bondBuff(a, c.id, 'hide', 20 * p, 12000, c.name, c.col) },
  { key: 'focus', word: 'Focus', icon: 1071, cd: 18000, text: p => `Gives you ${Math.round(14 * p)}% MP`, when: (w, a) => a.owner.mp < a.owner.maxMp * 0.7, run: (w, a, p) => { a.owner.mp = Math.min(a.owner.maxMp, a.owner.mp + a.owner.maxMp * 0.14 * p); } },
  { key: 'purge', word: 'Purge', icon: 1073, cd: 16000, text: p => `Cures the party and heals ${Math.round(6 * p)}%`, when: (w, a) => bondParty(w, a).some(q => q.status && (q.status.poison || q.status.burn || q.status.slow > 0 || q.status.freeze > 0)), run: (w, a, p) => bondParty(w, a).forEach(q => { for (const s of ['poison', 'burn', 'slow', 'freeze']) delete q.status[s]; heal(w, q, q.maxHp * 0.06 * p); }) },
];
// what comes with it, every time
const BOND_RIDER = [
  { word: 'Ember', col: '#ff8a4a', el: 'fire', text: 'burns monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'fire', a.atk)) },
  { word: 'Frost', col: '#9fe8ff', el: 'ice', text: 'slows monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => { m.status.slow = Math.max(m.status.slow || 0, 3000); }) },
  { word: 'Storm', col: '#ffe86a', el: 'lightning', text: 'jolts monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'lightning', a.atk)) },
  { word: 'Venom', col: '#9ae04a', el: 'poison', text: 'poisons monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'poison', a.atk)) },
  { word: 'Stone', col: '#d8b888', el: 'earth', text: 'cracks monsters\' armour', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'earth', a.atk)) },
  { word: 'Blood', col: '#ff6a7a', el: 'dark', text: 'heals them 8%', run: (w, a) => heal(w, a, a.maxHp * 0.08) },
  { word: 'Star', col: '#c8b8ff', el: 'holy', text: 'gives you 5% MP', run: (w, a) => { a.owner.mp = Math.min(a.owner.maxMp, a.owner.mp + a.owner.maxMp * 0.05); } },
  { word: 'Gale', col: '#8fffd0', el: 'wind', text: 'blows monsters back', run: (w, a) => bondFoes(w, a, 80).forEach(m => { const d = Math.hypot(m.x - a.x, m.y - a.y) || 1; m.vx = (m.x - a.x) / d * 160; m.vy = (m.y - a.y) / d * 160; }) },
  { word: 'Keen', col: '#ffd23f', el: 'holy', text: 'sharpens your crits for 8 s', run: (w, a, c) => bondBuff(a.owner, c.id + 'k', 'crit', 12, 8000, 'Keen', '#ffd23f') },
];
const BOND_STARTERS = [
  { id: 'rally', lv: 0, name: 'Rally Cry', col: '#ff9a5a', icon: 1018, cd: 20000, text: () => 'Every monster nearby turns on them for 6 s', when: (w, a, F) => F.length, run: (w, a, p) => bondFoes(w, a, 220).forEach(m => { m.tauntBy = a; m.tauntT = 6000 * p; }) },
  { id: 'iron', lv: 0, name: 'Iron Will', col: '#b8c8ff', icon: 1033, cd: 60000, text: () => 'Double defence for 30 s', when: (w, a, F) => F.length && !(a.ironT > 0) && a.hp < a.maxHp * 0.75, run: (w, a) => { a.ironT = 30000; a.def *= 2; a.pet.guard = 0.5; } },   // (at low levels defence alone hardly shows, so it also halves what gets through)
  { id: 'mend', lv: 0, name: 'Mending Light', col: '#8fffb0', icon: 1069, cd: 15000, text: p => `Heals you, your pets and themselves ${Math.round(16 * p)}% HP`, when: (w, a) => bondParty(w, a).some(q => q.hp < q.maxHp * 0.7), run: (w, a, p) => bondParty(w, a).forEach(q => { heal(w, q, q.maxHp * 0.16 * p); w.rings.push({ x: q.x, y: q.y, r: 16, t: 0, col: '#8fffb0' }); }) },
];
// the 99: every main with every rider, dealt out in a fixed shuffled order so each level brings something different, each with an icon of its own
const BOND_ICONS = Array.from({ length: 116 }, (_, i) => 981 + i).filter(i => ![1018, 1033, 1068, 1069].includes(i));
const BOND_LEVELS = (() => {
  const L = []; BOND_MAIN.forEach((M, i) => BOND_RIDER.forEach((R, j) => L.push({ M, R, sort: (i * 37 + j * 61 + i * j * 13) % 197 + (i + j * 11) / 1000 })));
  return L.sort((a, b) => a.sort - b.sort).map(({ M, R }, i) => ({ id: 'b' + (i + 1), lv: i + 1, name: `${R.word} ${M.word}`, col: R.col, el: R.el, icon: BOND_ICONS[i * 37 % BOND_ICONS.length], cd: M.cd, grow: 1 + i * 0.012, text: p => `${M.text(p)}, and ${R.text}`, when: M.when, run: (w, a, p, F, c) => { M.run(w, a, p, F, c); R.run(w, a, c); } }));
})();
const BOND_ALL = [...BOND_STARTERS, ...BOND_LEVELS], bondCard = id => BOND_ALL.find(c => c.id === id);
function bondOf(P) { P.bond = P.bond || { on: BOND_STARTERS.map(c => c.id), rank: {}, xp: {} }; P.bond.gone = P.bond.gone || {}; delete P.cards; return P.bond; }
const bondOwned = (P, c) => c.lv <= P.lv && !bondOf(P).gone[c.id];
const bondRank = (P, id) => bondOf(P).rank[id] || 0;
const bondPow = (P, c) => (c.grow || 1) * (1 + bondRank(P, c.id) * 0.15);
const bondCd = (P, c) => c.cd * (1 - bondRank(P, c.id) * 0.04);
const bondNeed = r => r + 1;
function bondGrant(game, P) { const c = BOND_LEVELS[P.lv - 1]; if (!c) return; const B = bondOf(P); game.toast(`New Bond Card: ${c.name}!`, c.col); const i = B.on.indexOf(null); if (i >= 0) B.on[i] = c.id; else if (B.on.length < BOND.slots) B.on.push(c.id); }
function bondCast(w, a, c, P, F) {
  c.run(w, a, bondPow(P, c), F, c); a.bondT[c.id] = bondCd(P, c); a.bondGap = BOND.gap; floatText(w, a.x, a.y - (a.h || 26) - 16, c.name.toUpperCase(), c.col, 8.5); w.rings.push({ x: a.x, y: a.y, r: 30, t: 0, col: c.col }, { x: a.x, y: a.y, r: 16, t: -90, col: '#ffffff' });
  for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; w.particles.push({ x: a.x, y: a.y - 12, vx: Math.cos(an) * 80, vy: Math.sin(an) * 55, t: 0, life: 380, col: c.col, size: 2 }); }
}
// once a frame: the first active card the fight calls for
function partnerBondTick(w, dt) {
  const a = w.actors.find(q => q.heroPartner && !q.dead); if (!a) return; a.bondT = a.bondT || {}; for (const k in a.bondT) a.bondT[k] -= dt; a.bondGap = (a.bondGap || 800) - dt;
  if (a.ironT > 0 && (a.ironT -= dt) <= 0) { a.def /= 2; a.pet.guard = 0; floatText(w, a.x, a.y - 30, 'Iron Will fades', '#b8c8ff', 7); }
  if (a.bondGap > 0 || w.peaceful || (w.isTown && w.isTown(a.x)) || a.state === 'air' || a.state === 'down') return;
  const P = partnerOf(GAME.profile), F = bondFoes(w, a, BOND.near).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y));
  for (const id of bondOf(P).on) { const c = bondCard(id); if (!c || (a.bondT[id] || 0) > 0 || !c.when(w, a, F)) continue; bondCast(w, a, c, P, F); return; }
}
// ---------------------------------------------------------------- merging one Bond Card into another (it is gone for good). The three starters and active cards can't be fed.
const bondFodder = (P, id) => { const B = bondOf(P); return BOND_LEVELS.filter(c => bondOwned(P, c) && c.id !== id && !B.on.includes(c.id)); };
const bondWorth = (P, c) => 1 + bondRank(P, c.id);
function bondMerge(game, id, food) {
  const P = partnerOf(game.profile), B = bondOf(P), c = bondCard(id), got = bondWorth(P, food); if (bondRank(P, id) >= BOND.maxRank) { game.toast(`${c.name} is at its highest rank`, '#c9c1a8'); return; }
  B.gone[food.id] = true; delete B.rank[food.id]; delete B.xp[food.id]; B.xp[id] = (B.xp[id] || 0) + got; let up = false;
  while (bondRank(P, id) < BOND.maxRank && B.xp[id] >= bondNeed(bondRank(P, id))) { B.xp[id] -= bondNeed(bondRank(P, id)); B.rank[id] = bondRank(P, id) + 1; up = true; }
  game.toast(up ? `${c.name} reached rank ${B.rank[id]}!` : `${c.name} took in ${food.name}`, c.col); game.save();
}
// ---------------------------------------------------------------- the BOND tab: their six cards
const bondSlot = i => { const w = 104, h = 88, gap = 11, x0 = PU_R.x + (PU_R.w - w * 3 - gap * 2) / 2; return { x: x0 + (i % 3) * (w + gap), y: PU_R.y + 34 + Math.floor(i / 3) * (h + 6), w, h }; };
const bondMergeBtn = () => ({ x: PU_R.x + PU_R.w - 72, y: PU_R.y + 217 + 33, w: 54, h: 16, label: 'MERGE', primary: true, col: '#ffd27a' });
const bondOpen = (m, slot) => { m.pick = { kind: 'bond', slot, cur: 0, scroll: 0 }; };
const bondOpenMerge = (m, id) => { m.pick = { kind: 'merge', id, cur: 0, scroll: 0, ask: false, back: m.pick }; };
function updateBondTab(game, m, k) {
  const P = partnerOf(game.profile), B = bondOf(P); m.cur = clamp(m.cur || 0, 0, BOND.slots - 1);
  if (k.l) m.cur = (m.cur + BOND.slots - 1) % BOND.slots; if (k.r) m.cur = (m.cur + 1) % BOND.slots; if (k.u || k.d) m.cur = (m.cur + 3) % BOND.slots;
  for (let i = 0; i < BOND.slots; i++) { const R = bondSlot(i); if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; bondOpen(m, i); return; } }
  const c = bondCard(B.on[m.cur]), mb = bondMergeBtn();
  if (c && bondRank(P, c.id) < BOND.maxRank && (hit('KeyM') || clicked(mb.x, mb.y, mb.w, mb.h))) { bondOpenMerge(m, c.id); return; }
  if (k.ok) bondOpen(m, m.cur);
}
// the rows of the choosing screen
function bondRows(P, pick) {
  const B = bondOf(P); if (pick.kind === 'merge') return bondFodder(P, pick.id).map(c => ({ c }));
  const mine = B.on[pick.slot], rows = mine ? [{ none: true }] : [], free = BOND_ALL.filter(c => !B.gone[c.id] && (c.id === mine || !B.on.includes(c.id))).sort((a, b) => (b.id === mine) - (a.id === mine));
  return rows.concat(free.filter(c => bondOwned(P, c)).map(c => ({ c })), free.filter(c => !bondOwned(P, c)).map(c => ({ c, locked: true })));
}
const bondAskBtn = i => ({ x: VW / 2 - 104 + i * 110, y: VH / 2 + 22, w: 98, h: 18, label: i ? 'KEEP IT [Esc]' : 'MERGE [Enter]', primary: !i, col: i ? '#c8d0de' : '#ffd27a' });
function updateBondPick(game, m) {
  const P = partnerOf(game.profile), B = bondOf(P), pick = m.pick, k = navInput(), rows = bondRows(P, pick), n = rows.length;
  if (pick.ask) { const Y = bondAskBtn(0), N = bondAskBtn(1); if (k.back || clicked(N.x, N.y, N.w, N.h)) pick.ask = false; else if (k.ok || clicked(Y.x, Y.y, Y.w, Y.h)) { bondMerge(game, pick.id, rows[pick.cur].c); pick.ask = false; pick.cur = clamp(pick.cur, 0, Math.max(0, n - 2)); } return; }
  if (k.back) { m.pick = pick.back || null; return; }
  if (k.u && n) pick.cur = (pick.cur + n - 1) % n; if (k.d && n) pick.cur = (pick.cur + 1) % n;
  if (mouse.wheel) { pick.scroll += Math.sign(mouse.wheel); mouse.wheel = 0; pick.scroll = clamp(pick.scroll, 0, Math.max(0, n - BOND.rows)); pick.cur = clamp(pick.cur, pick.scroll, pick.scroll + BOND.rows - 1); }
  if (pick.cur < pick.scroll) pick.scroll = pick.cur; if (pick.cur >= pick.scroll + BOND.rows) pick.scroll = pick.cur - BOND.rows + 1;
  for (let i = 0; i < BOND.rows; i++) { const j = pick.scroll + i, R = bondRow(i); if (j < n && clicked(R.x, R.y, R.w, R.h)) { if (pick.cur === j) k.ok = true; pick.cur = j; } }
  const r = rows[pick.cur]; if (!r) return;
  if (pick.kind === 'merge') { if (k.ok) { if (bondRank(P, pick.id) >= BOND.maxRank) game.toast('That card is at its highest rank', '#c9c1a8'); else pick.ask = true; } return; }
  if (hit('KeyM') && r.c && !r.locked && bondRank(P, r.c.id) < BOND.maxRank) { bondOpenMerge(m, r.c.id); return; }
  if (!k.ok) return;
  if (r.locked) { game.toast(`${r.c.name} comes at partner level ${r.c.lv}`, '#ff8a8a'); return; }
  B.on[pick.slot] = r.none ? null : r.c.id; m.pick = null; game.save();
}
// a card's face: big on the choosing screen, compact in the six slots
function drawBondFace(c, P, x, y, w, h, now, status, sel) {
  const big = h > 120, cx = x + w / 2, r = bondRank(P, c.id), g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mixCol(c.col, '#22160e', 0.5)); g.addColorStop(0.5, '#302014'); g.addColorStop(1, '#160f09');
  ctx.save(); ctx.shadowColor = sel ? '#ffffff' : hexA(c.col, 0.7); ctx.shadowBlur = (sel ? 7 : 4) * RES; ctx.fillStyle = g; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = sel ? '#ffffff' : goldFrameGrad(y, h); ctx.lineWidth = 1.6; rrect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 6); ctx.stroke(); ctx.strokeStyle = hexA(c.col, 0.6); ctx.lineWidth = 0.8; rrect(ctx, x + 3.5, y + 3.5, w - 7, h - 7, 4); ctx.stroke();
  const sy = y + (big ? 46 : 25), sr = big ? 32 : 17; puSocket(cx, sy, sr, '', c.col, true, false); iconCentered('items', ITEM2_BASE + c.icon, cx, sy + (big ? Math.sin(now / 500) * 1.5 : 0), sr * 1.25);
  const ny = y + (big ? 90 : 51); drawPix(pixText(c.name, fontPx(big ? 10 : 8), 700, ['#ffffff', '#ffffff', '#ffffff'], '#14100c'), cx, ny, 'center');
  for (let i = 0; i < BOND.maxRank; i++) { const px = cx + (i - 4) * 7, py = ny + 10; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.fillStyle = i < r ? '#ffd23f' : 'rgba(255,255,255,0.14)'; ctx.fillRect(-1.8, -1.8, 3.6, 3.6); ctx.restore(); }
  if (big) wrap(c.text(bondPow(P, c)), w - 20, 8).slice(0, 5).forEach((s, i) => petInk(s, cx, ny + 24 + i * 11, '#e4e6ee', 8, 'center', false));
  petInk(status, cx, y + h - 10, big ? c.col : '#c8d0e0', big ? 8 : 7.5, 'center');
}
function drawBondTab(game, m, now, a, infoY, cx2) {
  const P = partnerOf(game.profile), B = bondOf(P), have = BOND_ALL.filter(c => bondOwned(P, c)).length; m.cur = clamp(m.cur || 0, 0, BOND.slots - 1);
  partnerHeading(`BOND CARDS ${have} / ${BOND_ALL.length}`, PU_R.y + 18, now);
  for (let i = 0; i < BOND.slots; i++) {
    const R = bondSlot(i), c = bondCard(B.on[i]), sel = m.cur === i, left = c && a && a.bondT ? a.bondT[c.id] || 0 : 0;
    if (c) { drawBondFace(c, P, R.x, R.y, R.w, R.h, now, left > 0 ? `Ready in ${Math.ceil(left / 1000)}s` : `Every ${Math.round(bondCd(P, c) / 1000)}s`, sel); continue; }
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, '#3c2819'); g.addColorStop(1, '#18100a'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 6); ctx.fill(); ctx.strokeStyle = sel ? '#ffffff' : '#4a5468'; ctx.lineWidth = sel ? 1.6 : 1; rrect(ctx, R.x + 0.8, R.y + 0.8, R.w - 1.6, R.h - 1.6, 6); ctx.stroke();
    puSocket(R.x + R.w / 2, R.y + 34, 17, '+', '#8a94a8', false, false); petInk('Empty', R.x + R.w / 2, R.y + 68, '#9aa4b8', 8, 'center');
  }
  partnerInfoBox(infoY); const c = bondCard(B.on[m.cur]);
  if (!c) { petInk('Empty slot', cx2, infoY + 19, '#c8d0e0', 10, 'center'); petInk('Enter: choose a Bond Card', cx2, infoY + 36, '#ffe9a8', 8, 'center', false); return; }
  const r = bondRank(P, c.id); text(`${c.name}${r ? ` +${r}` : ''}`, PU_R.x + 20, infoY + 11, c.col, 9, 'left');
  wrap(c.text(bondPow(P, c)), PU_R.w - 44, 8).slice(0, 2).forEach((s, i) => petInk(s, PU_R.x + 20, infoY + 23 + i * 10, '#e4e6ee', 8, 'left', false));
  petInk(r >= BOND.maxRank ? 'Highest rank · Enter: change' : 'Enter: change · M: merge', PU_R.x + 20, infoY + 45, '#ffe9a8', 8, 'left', false);
  if (r < BOND.maxRank) popupButton(bondMergeBtn(), now);
}
// the choosing screen: the card itself on the left, the list on the right
const bondRow = i => ({ x: PU_R.x + 10, y: PU_R.y + 30 + i * 49, w: PU_R.w - 28, h: 46 });
function drawBondRow(r, P, R, sel, pick, now) {
  const { x, y, w, h } = R, c = r.c, lock = r.locked, col = r.none ? '#c9c1a8' : c.col, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lock ? '#2c1d12' : sel ? '#4a5670' : '#34405a'); g.addColorStop(0.5, lock ? '#22160e' : '#3c2819'); g.addColorStop(1, '#1b120b');
  ctx.save(); if (sel) { ctx.shadowColor = hexA(col, 0.8); ctx.shadowBlur = 5 * RES; } ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill(); ctx.restore();
  ctx.save(); rrect(ctx, x, y, w, h, 5); ctx.clip(); ctx.fillStyle = lock ? '#563924' : col; ctx.fillRect(x, y, 3, h); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, y, w, 1.5); ctx.restore();
  ctx.strokeStyle = sel ? '#ffffff' : lock ? '#563924' : goldFrameGrad(y, h); ctx.lineWidth = sel ? 1.5 : 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  if (r.none) { puSocket(x + 26, y + h / 2, 16, '✕', col, true, false); petInk('Take it off', x + 50, y + 17, '#ffffff', 10, 'left'); petInk('Leave this slot empty', x + 50, y + 31, '#c8d0e0', 8, 'left', false); return; }
  puSocket(x + 26, y + h / 2, 16, lock ? '?' : '', lock ? '#5a6478' : col, !lock, lock); if (!lock) iconCentered('items', ITEM2_BASE + c.icon, x + 26, y + h / 2, 21);
  petInk(c.name, x + 50, y + 11, lock ? '#7a8498' : col, 10, 'left');
  if (lock) petInk(`Comes at partner level ${c.lv}`, x + 50, y + 27, '#7a8498', 8, 'left', false);
  else wrap(c.text(bondPow(P, c)), w - 112, 8).slice(0, 2).forEach((s, i) => petInk(s, x + 50, y + 23 + i * 10, '#e4e6ee', 8, 'left', false));
  if (lock) return; const rk = bondRank(P, c.id);
  if (pick.kind === 'merge') { petInk(`+${bondWorth(P, c)}`, x + w - 12, y + 17, '#8fffb0', 12, 'right'); petInk(bondWorth(P, c) > 1 ? 'points' : 'point', x + w - 12, y + 32, '#c8d0e0', 7.5, 'right', false); return; }
  if (rk) petInk(`+${rk}`, x + w - 12, y + 15, '#ffd23f', 11, 'right'); petInk(`Every ${Math.round(bondCd(P, c) / 1000)}s`, x + w - 12, y + 32, '#c8d0e0', 7.5, 'right', false);
}
function drawBondPick(game, m, now) {
  const P = partnerOf(game.profile), pick = m.pick, merge = pick.kind === 'merge', rows = bondRows(P, pick), r = rows[pick.cur], sh = puShades({ col: HERO_P.theme }), target = merge ? bondCard(pick.id) : r && r.c, cx = PU_L.x + PU_L.w / 2;
  goldTitle(merge ? `MERGE INTO ${target.name.toUpperCase()}` : `BOND CARD FOR ${P.name.toUpperCase()}`, VW / 2, 16, 15, now);
  drawIronFrame(PU, sh.plate[0], sh.plate[1]); drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  partnerHeading(merge ? 'SPARE BOND CARDS' : 'CHOOSE A CARD', PU_R.y + 16, now);
  if (!rows.length) { petInk('No spare Bond Cards yet', PU_R.x + PU_R.w / 2, PU_R.y + 120, '#f0e6d2', 10, 'center'); petInk('Starters and active cards can\'t be merged.', PU_R.x + PU_R.w / 2, PU_R.y + 138, '#c8d0e0', 8, 'center', false); }
  for (let i = 0; i < BOND.rows; i++) { const j = pick.scroll + i; if (rows[j]) drawBondRow(rows[j], P, bondRow(i), j === pick.cur, pick, now); }
  if (rows.length > BOND.rows) { const X = PU_R.x + PU_R.w - 14, Y = PU_R.y + 30, H = 49 * BOND.rows - 3; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(X, Y, 3, H); ctx.fillStyle = '#ffd27a'; ctx.fillRect(X, Y + H * pick.scroll / rows.length, 3, Math.max(8, H * BOND.rows / rows.length)); }
  const W = 150, H = 208, Y = PU_L.y + 8;
  if (target && !(r && r.locked)) drawBondFace(target, P, cx - W / 2, Y, W, H, now, `Every ${Math.round(bondCd(P, target) / 1000)}s`, false);
  else { ctx.fillStyle = 'rgba(22,15,9,0.7)'; rrect(ctx, cx - W / 2, Y, W, H, 6); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 1; rrect(ctx, cx - W / 2 + 0.5, Y + 0.5, W - 1, H - 1, 6); ctx.stroke(); petInk(r && r.locked ? `Partner level ${r.c.lv}` : 'No card', cx, Y + H / 2, '#9aa4b8', 10, 'center'); }
  const bx = PU_L.x + 12, bw = PU_L.w - 24, rk = target ? bondRank(P, target.id) : 0, xp = target ? bondOf(P).xp[target.id] || 0 : 0;
  if (target && !(r && r.locked)) puBar(bx, Y + H + 8, bw, rk >= BOND.maxRank ? 1 : xp / bondNeed(rk), '#ffd27a', '★', rk >= BOND.maxRank ? 'Highest rank' : `Rank ${rk} · ${xp} / ${bondNeed(rk)} to the next`);
  petInk(merge ? 'Enter: merge · Esc: back' : 'Enter: choose · M: merge', cx, PU_L.y + PU_L.h - 26, '#ffe9a8', 8, 'center', false); if (!merge) petInk('Esc: back', cx, PU_L.y + PU_L.h - 13, '#9aa4b8', 7.5, 'center', false);
  if (pick.ask && r) {
    ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH); const Q = { x: VW / 2 - 170, y: VH / 2 - 56, w: 340, h: 112 }; drawIronFrame(Q, '#3a2230', '#1a1018'); drawSlatePage({ x: Q.x + 8, y: Q.y + 8, w: Q.w - 16, h: Q.h - 16 }, '#2a2030', '#161018');
    goldTitle(`FEED ${r.c.name.toUpperCase()}?`, VW / 2, Q.y + 26, 12, now); petInk(`It goes into ${target.name} for +${bondWorth(P, r.c)}.`, VW / 2, Q.y + 48, '#f0e6d2', 9, 'center'); petInk('It is gone for good.', VW / 2, Q.y + 63, '#ffb0a0', 9, 'center'); popupButton(bondAskBtn(0), now); popupButton(bondAskBtn(1), now);
  }
}

;
// ==== js/deckcircuit.js ====
'use strict';
// THE MAGIC CIRCUIT: the DECK page of the inventory book, on its two pages like every other tab. Your ten deck cards sit round the hero in a board of neon traces, each wired to the hero by a line in its element's colour that runs with light
// while a card is in the place; an empty place stays dark. Pick a place on the board, then a card on the right to set in it (a card already in the deck swaps places).
// The circle behind the hero can be changed (pr.heroBg, DC_SCENES), and PASSIVES adds up what the ten cards give together.
// m.circuit = { cur: place, list: choosing from the cards?, lc: card cursor, scroll: first row, pass: showing the passives? }.
const DC = { B: { x: PAGE_L.x + 6, y: 86, w: PAGE_L.w - 12, h: 236 }, hub: { x: PAGE_L.x + PAGE_L.w / 2, y: 204, r: 30 }, cw: 32, ch: 44, ring: 78, chain: 39, P: PAGE_R, L: { x: PAGE_R.x + 13, y: 102, cw: 36, ch: 50, gx: 6, gy: 4, cols: 6, rows: 2 }, info: 212 };
// the ten places, clockwise from the top. bend: where the trace turns towards the hero
const DC_SLOTS10 = [[0, -96, 0], [62, -90, 'v'], [104, -38, 'h'], [104, 38, 'h'], [62, 90, 'v'], [0, 96, 0], [-62, 90, 'v'], [-104, 38, 'h'], [-104, -38, 'h'], [-62, -90, 'v']].map(([x, y, bend]) => ({ x: DC.hub.x + x, y: DC.hub.y + y, bend }));
const DC_CORNERS = [[DC.B.x + 12, DC.B.y + 12, '#ff4ad8'], [DC.B.x + DC.B.w - 12, DC.B.y + 12, '#3ad8ff'], [DC.B.x + 12, DC.B.y + DC.B.h - 12, '#ff4ad8'], [DC.B.x + DC.B.w - 12, DC.B.y + DC.B.h - 12, '#4aff8a']];
// A BIGGER DECK (deckplus.js deckMax): with 11-15 places they spread evenly round an oval and the cards shrink a little; with 10 nothing changes
const DC_SLOT_SETS = {};
function dcSlots() {
  const n = typeof deckMax === 'function' ? deckMax(window.GAME && GAME.profile) : 10; if (n <= 10) return DC_SLOTS10;
  if (DC_SLOT_SETS[n]) return DC_SLOT_SETS[n];
  return (DC_SLOT_SETS[n] = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2, x = Math.round(Math.cos(a) * 110), y = Math.round(Math.sin(a) * 96);
    return { x: DC.hub.x + x, y: DC.hub.y + y, bend: Math.abs(x) < 12 ? 0 : Math.abs(x) > Math.abs(y) * 1.1 ? 'h' : 'v' }; }));
}
const dcSize = () => (dcSlots().length > 10 ? { w: 27, h: 37 } : { w: DC.cw, h: DC.ch });
const dcRect = i => { const S = dcSlots()[i], Z = dcSize(); return { x: S.x - Z.w / 2, y: S.y - Z.h / 2, w: Z.w, h: Z.h }; };
const dcCell = i => ({ x: DC.L.x + (i % DC.L.cols) * (DC.L.cw + DC.L.gx), y: DC.L.y + Math.floor(i / DC.L.cols) * (DC.L.ch + DC.L.gy), w: DC.L.cw, h: DC.L.ch });
// (four buttons since 2026-11-20: UNEQUIP ALL joined them, the user: "put a unequip all button")
const dcTakeBtn = () => ({ x: DC.P.x + 12, y: 284, w: 58, h: 20 }), dcAllBtn = () => ({ x: DC.P.x + 74, y: 284, w: 66, h: 20 }), dcPassBtn = () => ({ x: DC.P.x + 144, y: 284, w: 66, h: 20 }), dcCloseBtn = () => ({ x: DC.P.x + 214, y: 284, w: 44, h: 20 });
const dcHubW = pr => Math.max(52, textW(((pr.look && pr.look.name) || 'HERO').toUpperCase(), 7.5) + 16), dcHubBtn = (pr, i) => ({ x: DC.hub.x + (i ? 1 : -1) * (dcHubW(pr) / 2 + 9) - 6, y: DC.hub.y + DC.hub.r - 7, w: 12, h: 13 });
function dcNextScene(game, step) { const pr = game.profile, n = DC_SCENES.length; pr.heroBg = ((pr.heroBg || 0) + step + n) % n; game.toast(`Background: ${DC_SCENES[pr.heroBg].name}`, '#ffe9a8'); game.save(); }
// the ten cards' passives added together, capped as they are in a fight, most cards first
function dcPassives(pr) {
  const count = {}, list = pr.deck.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean).flatMap(cardPassives), sum = sumPassives(list); list.forEach(p => { count[p.id] = (count[p.id] || 0) + 1; });
  return Object.keys(sum).sort((a, b) => count[b] - count[a] || sum[b] / PASSIVES[b].cap - sum[a] / PASSIVES[a].cap).map(id => ({ id, v: sum[id], n: count[id], capped: sum[id] >= PASSIVES[id].cap }));
}
function dcChips(pr) {
  const els = [...new Set(cardStacks(pr).filter(x => !x.c.fusion).map(x => cardElement(x.c)))].sort(), out = [{ id: null, label: 'ALL', w: 22 }, ...els.map(e => ({ id: e, label: EL_GLYPH[e] || '•', w: 18, col: TF_RING[e] }))];
  let x = DC.P.x + 13; for (const c of out) { c.x = x; c.y = 86; c.h = 13; x += c.w + 2; } return out;
}
// the little disc behind the DECK button: a dark plate, a turning ring of the circuit's colours, a gold rim
function dcBadge(cx, cy, r, now) {
  ctx.save(); ctx.fillStyle = '#2a1c12'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 1; ctx.stroke();
  ['#ff4ad8', '#4ad8ff', '#4aff8a', '#ffd23f'].forEach((c, i) => { const a = now / 1400 + i * Math.PI / 2; ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, r - 2.4, a, a + Math.PI / 2 - 0.25); ctx.stroke(); }); ctx.restore();
}
function circuitOpen(pr, m) { m.circuit = { cur: Math.min(pr.deck.length, deckMax(pr) - 1), list: false, lc: 0, scroll: 0 }; }
// a card into a place: a spare copy goes in; with no spare the one in the deck changes places
function dcPlace(game, m, st) {
  const pr = game.profile, C = m.circuit, D = pr.deck, spare = st.cards.find(x => !D.includes(x.uid)), had = st.cards.find(x => D.includes(x.uid));
  if (spare) { if (C.cur < D.length) { const old = D[C.cur]; D[C.cur] = spare.uid; pr.spells = pr.spells.map(u => u === old ? null : u); } else D.push(spare.uid); }
  else { const a = D.indexOf(had.uid), to = Math.min(C.cur, D.length - 1); D[a] = D[to]; D[to] = had.uid; }
  C.cur = D.length < deckMax(pr) ? D.length : C.cur; game.save();
}
function dcTakeOut(game, m) { const pr = game.profile, u = pr.deck[m.circuit.cur]; if (!u) return; pr.deck = pr.deck.filter(x => x !== u); pr.spells = pr.spells.map(x => x === u ? null : x); game.save(); }
// every card out of the deck (and off Q / E / R) at once: a first press asks, a second does it; U undoes it (deckplus.js)
function dcTakeAll(game, m) {
  const pr = game.profile, C = m.circuit; if (!pr.deck.length) { game.toast('The deck is already empty', '#c9c1a8'); return; }
  if (!(C.allAsk > performance.now())) { C.allAsk = performance.now() + 2500; return; }
  C.allAsk = 0;   // (deckplus.js keeps the undo step itself: it saves the deck before every change made on this page)
  const n = pr.deck.length; pr.deck = []; pr.spells = (pr.spells || []).map(() => null); game.save(); if (game.refreshPlayer) game.refreshPlayer();
  game.toast(`All ${n} cards taken out of the deck (U: undo)`, '#ffd27a');
}
function updateCircuit(game, m) {
  const pr = game.profile, C = m.circuit, list = pickerList(pr, m), n = list.length, L = DC.L, k = navInput();
  C.lc = clamp(C.lc, 0, Math.max(0, n - 1));
  const Pb = dcPassBtn(), Xb = dcCloseBtn(); if (hit('KeyP') || clicked(Pb.x, Pb.y, Pb.w, Pb.h)) { C.pass = !C.pass; return; }
  if (C.pass) { if (k.back || clicked(Xb.x, Xb.y, Xb.w, Xb.h)) C.pass = false; return; }
  for (let i = 0; i < 2; i++) { const B = dcHubBtn(pr, i); if (clicked(B.x, B.y, B.w, B.h)) { dcNextScene(game, i ? 1 : -1); return; } }
  if (hit('KeyB') || (mouse.click && Math.hypot(mouse.x - DC.hub.x, mouse.y - DC.hub.y) < DC.hub.r)) { dcNextScene(game, 1); return; }
  if (C.list) {
    if (k.back) { C.list = false; return; }
    if (k.l) C.lc = Math.max(0, C.lc - 1); if (k.r) C.lc = Math.min(n - 1, C.lc + 1); if (k.u) C.lc = Math.max(0, C.lc - L.cols); if (k.d) C.lc = Math.min(n - 1, C.lc + L.cols);
    const row = Math.floor(C.lc / L.cols); if (row < C.scroll) C.scroll = row; if (row >= C.scroll + L.rows) C.scroll = row - L.rows + 1;
    if (k.ok && list[C.lc]) dcPlace(game, m, list[C.lc]);
  } else {
    if (k.back) { m.circuit = null; return; }
    { const NS = dcSlots().length; if (k.l || k.u) C.cur = (C.cur + NS - 1) % NS; if (k.r || k.d) C.cur = (C.cur + 1) % NS; }
    if (k.ok && n) { C.list = true; return; }
    if (hit('KeyX', 'Delete')) dcTakeOut(game, m);
    const key = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1; if (key >= 0 && pr.deck[C.cur]) equipSpell(game, pr.deck[C.cur], key);
  }
  if (mouse.wheel) { C.scroll = clamp(C.scroll + Math.sign(mouse.wheel), 0, Math.max(0, Math.ceil(n / L.cols) - L.rows)); mouse.wheel = 0; }
  for (let i = 0; i < dcSlots().length; i++) { const R = dcRect(i); if (clicked(R.x, R.y, R.w, R.h)) { C.cur = i; C.list = true; return; } }
  for (const ch of dcChips(pr)) if (clicked(ch.x, ch.y, ch.w, ch.h)) { m.elFilter = ch.id; C.lc = 0; C.scroll = 0; return; }
  for (let i = 0; i < L.cols * L.rows; i++) { const j = C.scroll * L.cols + i, R = dcCell(i); if (list[j] && clicked(R.x, R.y, R.w, R.h)) { C.lc = j; dcPlace(game, m, list[j]); return; } }
  const T = dcTakeBtn(), X = dcCloseBtn(), Al = dcAllBtn(); if (clicked(T.x, T.y, T.w, T.h)) dcTakeOut(game, m); if (clicked(X.x, X.y, X.w, X.h)) m.circuit = null; if (clicked(Al.x, Al.y, Al.w, Al.h)) dcTakeAll(game, m);
}
// a neon trace: a wide soft glow, the colour, a white core
function dcTrace(g, pts, col, w = 1.6) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = hexA(col, 0.22); g.lineWidth = w * 3.4; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = w * 0.35; g.stroke();
}
// A LIT TRACE AS A MAGIC CIRCUIT (2026-11-20, the user: "thinner lines like Fate/stay anime"; the rails, pads and chips tried before it
// were too heavy): a hair-thin line of light with a soft glow, fine veins branching off it at right angles, and streaks of light
// flowing along it to the hero
function dcVein(g, pts, col, now, i) {
  const line = (w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'miter'; g.globalCompositeOperation = 'lighter';
  line(3.2, hexA(col, 0.14)); line(0.9, hexA(col, 0.9)); line(0.35, 'rgba(255,255,255,0.85)');
  // the fine veins: short right-angled branches off each stretch, alternating sides, the same every frame
  const r = seededRng(1000 + i * 37); g.lineWidth = 0.45; g.strokeStyle = hexA(col, 0.55);
  for (let j = 0; j + 1 < pts.length; j++) {
    const [ax, ay] = pts[j], [bx, by] = pts[j + 1], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / (d || 1), uy = (by - ay) / (d || 1);
    for (let t = 8, side = r() < 0.5 ? 1 : -1; t < d - 6; t += 9 + r() * 7, side = -side) {
      const x = ax + ux * t, y = ay + uy * t, out = 2.5 + r() * 3, run = 3 + r() * 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - uy * side * out, y + ux * side * out); g.lineTo(x - uy * side * out + ux * run, y + ux * side * out + uy * run); g.stroke();
      g.fillStyle = hexA(col, 0.8); g.fillRect(x - uy * side * out + ux * run - 0.5, y + ux * side * out + uy * run - 0.5, 1, 1);
    }
  }
  // the light running through it: two soft streaks from the card to the hero
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), total = seg.reduce((a, b) => a + b, 0);
  const at = dd => { let t = Math.max(0, Math.min(total, dd)), j = 0; while (j < seg.length - 1 && t > seg[j]) t -= seg[j++]; const k = t / (seg[j] || 1); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k]; };
  for (let b = 0; b < 2; b++) {
    const head = ((now / 1500 + b / 2 + i * 0.13) % 1) * (total + 14);
    for (let k = 0; k < 7; k++) { const [x, y] = at(head - k * 2), a = (1 - k / 7); g.fillStyle = k ? hexA(col, 0.5 * a) : 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(x, y, k ? 1.3 * a + 0.3 : 1, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}
// the trace of place i, from the card to the hero's rim
function dcPath(i) {
  const S = dcSlots()[i], H = DC.hub, a = Math.atan2(S.y - H.y, S.x - H.x), e = [H.x + Math.cos(a) * (H.r + 4), H.y + Math.sin(a) * (H.r + 4)];
  if (!S.bend) return [[S.x, S.y], e];
  const dy = Math.abs(S.y - H.y), dx = Math.abs(S.x - H.x), sx = Math.sign(S.x - H.x), sy = Math.sign(S.y - H.y);
  return [[S.x, S.y], S.bend === 'h' ? [H.x + sx * (dy + H.r * 0.8), S.y] : [S.x, H.y + sy * (dx + H.r * 0.3)], e];
}
// THE SCENES behind the hero, painted once at a low size so they come up as chunky pixels. dcBand: stripes of sky, top to bottom
const dcBand = (g, cols, s, y0 = 0) => cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, y0 + Math.floor(i * s / cols.length), 56, Math.ceil(s / cols.length) + 1); });
const dcPeak = (g, x, base, w, h, col, cap) => { g.fillStyle = col; for (let i = 0; i < h; i++) { const hw = Math.ceil(w * (h - i) / h); g.fillRect(x - hw, base - i, hw * 2, 1); } if (cap) { g.fillStyle = cap; for (let i = Math.floor(h * 0.68); i < h; i++) { const hw = Math.ceil(w * (h - i) / h); g.fillRect(x - hw, base - i, hw * 2, 1); } } };
const dcCloud = (g, x, y, w) => { g.fillStyle = '#ffffff'; g.fillRect(x, y, w, 3); g.fillRect(x + 2, y - 2, w - 5, 2); g.fillStyle = '#d8ecff'; g.fillRect(x + 1, y + 3, w - 2, 1); };
const dcStars = (g, s, n, seed, col = '#ffffff') => { const r = seededRng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(Math.floor(r() * s), Math.floor(r() * s * 0.7), 1, 1); };
const dcPine = (g, x, base, h, col) => { g.fillStyle = '#4a2c14'; g.fillRect(x, base - 2, 1, 2); g.fillStyle = col; for (let i = 0; i < h; i++) { const hw = Math.ceil((h - i) / 2); g.fillRect(x - hw + 1, base - 2 - i, hw * 2 - 1, 1); } };
const DC_SCENES = [
  { name: 'Arcane', draw(g, s) { dcBand(g, ['#281a11', '#4e3321', '#3a1a78', '#6a2ca8', '#a84ae0', '#6a2ca8', '#3a1a78', '#4e3321', '#281a11'], s); dcStars(g, s, 26, 5, '#e0c8ff'); } },
  { name: 'Sky', draw(g, s) { dcBand(g, ['#2a78e0', '#3a8cf0', '#54a4f8', '#74bcff', '#98d0ff', '#bce2ff'], s); dcCloud(g, 6, 14, 18); dcCloud(g, 32, 24, 16); dcCloud(g, 12, 40, 20); dcCloud(g, 38, 46, 14); } },
  { name: 'Mountain', draw(g, s) { dcBand(g, ['#4a9ae8', '#6ab0f0', '#8cc8f8', '#b0dcff', '#d0ecff'], s); dcCloud(g, 34, 10, 14); dcPeak(g, 40, 46, 20, 30, '#8a94a8', '#ffffff'); dcPeak(g, 16, 46, 22, 36, '#6a7488', '#ffffff'); dcPeak(g, 30, 50, 22, 18, '#4a5668', '#d8e4f0'); g.fillStyle = '#4a8a3a'; g.fillRect(0, 48, s, s - 48); g.fillStyle = '#3a6e2e'; g.fillRect(0, 52, s, s - 52); } },
  { name: 'Forest', draw(g, s) { dcBand(g, ['#8cd0f0', '#b0e0f0', '#d8f0e0'], s); g.fillStyle = '#58a84a'; g.fillRect(0, 34, s, s - 34); for (let i = 0; i < 9; i++) dcPine(g, i * 7 + 1, 38, 12, '#2e7a3a'); g.fillStyle = '#3e8a3a'; g.fillRect(0, 38, s, s - 38); for (let i = 0; i < 7; i++) dcPine(g, i * 9 + 3, 46, 16, '#1e5e2e'); g.fillStyle = '#2e6e2a'; g.fillRect(0, 46, s, s - 46); } },
  { name: 'Sea', draw(g, s) { dcBand(g, ['#e8603a', '#f08a4a', '#f8b060', '#ffd080'], 31); g.fillStyle = '#ffe8a0'; g.fillRect(20, 22, 16, 9); g.fillRect(23, 19, 10, 3); dcBand(g, ['#2a78b0', '#1e62a0', '#164e88', '#0e3a6e', '#583a25'], s - 31, 31); g.fillStyle = '#ffd080'; for (let i = 0; i < 8; i++) g.fillRect(22 + (i * 7) % 12, 33 + i * 2, 6, 1); g.fillStyle = '#8cc8e8'; for (let i = 0; i < 9; i++) g.fillRect((i * 13) % s, 34 + (i * 5) % 20, 5, 1); } },
  { name: 'Night', draw(g, s) { dcBand(g, ['#20150d', '#302014', '#442d1d', '#18285a'], s); dcStars(g, s, 40, 9); g.fillStyle = '#f0ecc8'; g.fillRect(36, 8, 9, 9); g.fillRect(38, 6, 5, 13); g.fillRect(34, 10, 13, 5); g.fillStyle = '#302014'; g.fillRect(39, 7, 7, 8); dcPeak(g, 14, 50, 22, 18, '#281a11'); dcPeak(g, 42, 50, 22, 14, '#342216'); g.fillStyle = '#20150d'; g.fillRect(0, 50, s, s - 50); } },
  { name: 'Volcano', draw(g, s) { dcBand(g, ['#1a0808', '#3a0e0e', '#6a1a10', '#a03014', '#d85a1e'], s); dcPeak(g, 28, 48, 24, 28, '#2a1a1a'); g.fillStyle = '#ff7a2a'; g.fillRect(25, 20, 7, 2); g.fillRect(27, 22, 3, 14); g.fillStyle = '#ffd23f'; g.fillRect(28, 18, 1, 22); g.fillRect(26, 14, 1, 4); g.fillRect(31, 11, 1, 5); g.fillStyle = '#1a0e0e'; g.fillRect(0, 48, s, s - 48); g.fillStyle = '#ff5a1a'; for (let i = 0; i < 6; i++) g.fillRect((i * 11 + 3) % s, 50 + (i * 3) % 6, 6, 1); } },
  { name: 'Snow', draw(g, s) { dcBand(g, ['#a8c8e0', '#c0d8ec', '#d8e8f4', '#ecf4fa'], s); dcPeak(g, 42, 42, 18, 18, '#d0dcea', '#ffffff'); for (let i = 0; i < 5; i++) dcPine(g, i * 11 + 4, 46, 12, '#3e6a6a'); g.fillStyle = '#ffffff'; g.fillRect(0, 45, s, s - 45); g.fillStyle = '#d8e8f4'; g.fillRect(6, 50, 16, 1); g.fillRect(30, 53, 18, 1); dcStars(g, s, 24, 3); } },
  { name: 'Sunset', draw(g, s) { dcBand(g, ['#3a1a6a', '#7a2a8a', '#c83a7a', '#f06a5a', '#f8a84a', '#ffd86a'], 42); g.fillStyle = '#fff0a0'; g.fillRect(22, 30, 12, 9); g.fillRect(25, 27, 6, 3); g.fillStyle = '#2a1430'; for (let i = 0; i < s; i++) g.fillRect(i, 42 - Math.floor(Math.abs(Math.sin(i / 7)) * 5), 1, 16); g.fillRect(0, 42, s, s - 42); } },
];
const DC_SCENE_C = {};
function dcScene(i) { i = (i || 0) % DC_SCENES.length; if (DC_SCENE_C[i]) return DC_SCENE_C[i]; const s = 56, c = document.createElement('canvas'); c.width = c.height = s; DC_SCENES[i].draw(c.getContext('2d'), s); return (DC_SCENE_C[i] = c); }
// the board that never changes, painted once: the dark page, its rings, chain and corner traces
let DC_BG = null;
function dcBackdrop() {
  if (DC_BG) return DC_BG; const c = document.createElement('canvas'); c.width = VW * RES; c.height = VH * RES; const g = c.getContext('2d'), B = DC.B, H = DC.hub; g.scale(RES, RES);
  const pg = g.createRadialGradient(H.x, H.y, 20, H.x, H.y, 170); pg.addColorStop(0, '#48301e'); pg.addColorStop(1, '#1c120c'); g.fillStyle = pg; g.fillRect(B.x, B.y, B.w, B.h); g.strokeStyle = '#5a6478'; g.lineWidth = 1; g.strokeRect(B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1);
  g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
  g.fillStyle = 'rgba(160,190,255,0.5)'; const r = seededRng(77); for (let i = 0; i < 60; i++) g.fillRect(B.x + r() * B.w, B.y + r() * B.h, r() < 0.2 ? 1.5 : 0.8, r() < 0.2 ? 1.5 : 0.8);
  // the rainbow ring and its faint echo
  const rc = g.createConicGradient(-Math.PI / 2, H.x, H.y); ['#ff4a8a', '#ffb04a', '#ffe84a', '#4aff8a', '#4ad8ff', '#8a6aff', '#ff4ad8', '#ff4a8a'].forEach((q, i) => rc.addColorStop(i / 7, q));
  g.strokeStyle = rc; g.globalAlpha = 0.2; g.lineWidth = 7; g.beginPath(); g.arc(H.x, H.y, DC.ring, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 0.85; g.lineWidth = 1.6; g.stroke(); g.globalAlpha = 0.3; g.lineWidth = 1; g.beginPath(); g.arc(H.x, H.y, DC.ring + 9, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  // the corners: a lit node with its traces running out along the edges
  for (const [x, y, col] of DC_CORNERS) {
    const sx = x < H.x ? 1 : -1, sy = y < H.y ? 1 : -1;
    [[[x + sx * 8, y], [x + sx * 30, y], [x + sx * 36, y + sy * 6]], [[x, y + sy * 8], [x, y + sy * 30], [x + sx * 6, y + sy * 36]], [[x + sx * 7, y + sy * 7], [x + sx * 18, y + sy * 18], [x + sx * 18, y + sy * 26]]].forEach(p => { dcTrace(g, p, col, 0.9); const [ex, ey] = p[p.length - 1]; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex, ey, 1.3, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = hexA(col, 0.25); g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
  }
  // the gold chain round the hero
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, x = H.x + Math.cos(a) * DC.chain, y = H.y + Math.sin(a) * DC.chain; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (i % 2 ? 0 : Math.PI / 2)); g.fillStyle = 'rgba(40,20,4,0.8)'; g.fillRect(-2.2, -1.4, 4.4, 2.8); g.strokeStyle = i % 2 ? '#ffd860' : '#c88a2a'; g.lineWidth = 0.9; g.strokeRect(-1.9, -1.1, 3.8, 2.2); g.restore(); }
  g.restore();
  return (DC_BG = c);
}
// DEPTH, drawn live over the painted backdrop (so it moves): the board darkens toward its edges, two rune rings turn
// against each other behind the rainbow ring, a six-point star turns slowly inside it, a band of light runs round the
// ring, motes drift up through it all, and the hero's medallion glows from behind
const DC_RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
function dcDepth(now) {
  const B = DC.B, H = DC.hub;
  ctx.save(); ctx.beginPath(); ctx.rect(B.x + 1, B.y + 1, B.w - 2, B.h - 2); ctx.clip();
  const vg = ctx.createRadialGradient(H.x, H.y, 60, H.x, H.y, 175); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,10,0.6)'); ctx.fillStyle = vg; ctx.fillRect(B.x, B.y, B.w, B.h);
  ctx.globalCompositeOperation = 'lighter';
  const back = ctx.createRadialGradient(H.x, H.y, 10, H.x, H.y, DC.ring + 26); back.addColorStop(0, `rgba(120,90,255,${0.16 + 0.05 * Math.sin(now / 900)})`); back.addColorStop(0.7, 'rgba(60,140,255,0.06)'); back.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = back; ctx.fillRect(B.x, B.y, B.w, B.h);
  for (const [r, sp, n, col, al] of [[DC.ring + 18, 1, 24, '150,190,255', 0.32], [DC.ring - 16, -1.6, 16, '255,200,120', 0.26]]) {   // the rune rings
    ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(now / 14000 * sp);
    ctx.strokeStyle = `rgba(${col},${al * 0.6})`; ctx.lineWidth = 0.6; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    // (the rune letters round these rings were taken off, 2026-11-13, the user's wish; the turning dashed rings stay)
    ctx.restore();
  }
  ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(-now / 20000);   // the star: two triangles
  ctx.strokeStyle = 'rgba(190,170,255,0.22)'; ctx.lineWidth = 0.9;
  for (const o of [0, Math.PI]) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = o + k * Math.PI * 2 / 3 - Math.PI / 2; ctx.lineTo(Math.cos(a) * (DC.ring - 8), Math.sin(a) * (DC.ring - 8)); } ctx.closePath(); ctx.stroke(); }
  ctx.restore();
  const sw = now / 1800 % (Math.PI * 2);   // light running round the ring
  for (let k = 0; k < 14; k++) { const a = sw - k * 0.045; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k / 14)})`; ctx.lineWidth = 2.6 - k * 0.12; ctx.beginPath(); ctx.arc(H.x, H.y, DC.ring, a - 0.05, a); ctx.stroke(); }
  for (let i = 0; i < 26; i++) {   // motes
    const k = ((now / (7000 + (i % 5) * 1300)) + i * 0.137) % 1, x = B.x + ((i * 53.7) % B.w) + Math.sin(now / 1500 + i) * 6, y = B.y + B.h - k * B.h;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = ['#8ad8ff', '#c8a0ff', '#ffd27a', '#8fffc0'][i % 4]; ctx.fillRect(Math.round(x), Math.round(y), i % 6 ? 1 : 2, i % 6 ? 1 : 2);
  }
  ctx.globalAlpha = 1;
  const hg = ctx.createRadialGradient(H.x, H.y, H.r - 4, H.x, H.y, H.r + 20), pu = 0.5 + 0.5 * Math.sin(now / 600); hg.addColorStop(0, `rgba(255,220,140,${0.35 + 0.15 * pu})`); hg.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(H.x, H.y, H.r + 20, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// under each card: a soft shadow, and a glow in its element's colour that breathes; an empty place gets a faint well of light
function dcSlotBase(i, c, now) {
  const R = dcRect(i), S = dcSlots()[i];
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, R.x + 2, R.y + 3, R.w, R.h, 4); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; const col = c ? TF_RING[cardElement(c)] || '#c8c8d8' : '#3a5a8a', k = 0.5 + 0.5 * Math.sin(now / 520 + i);
  const g = ctx.createRadialGradient(S.x, S.y, 4, S.x, S.y, R.h * 0.85); g.addColorStop(0, hexA(col, c ? 0.28 + 0.14 * k : 0.1)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(S.x - R.h, S.y - R.h, R.h * 2, R.h * 2);
  ctx.restore();
}
function drawCircuitHub(game, now) {
  const H = DC.hub, pr = game.profile;
  ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(now / 9000); const gg = ctx.createLinearGradient(-H.r, -H.r, H.r, H.r); gg.addColorStop(0, '#ffe9a8'); gg.addColorStop(0.5, '#c88a2a'); gg.addColorStop(1, '#6a4010'); ctx.fillStyle = gg;
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ctx.fillRect(-5, -H.r - 4, 10, 8); } ctx.restore();
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(H.x, H.y, H.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 1; ctx.stroke();
  const st = ctx.createLinearGradient(0, H.y - H.r, 0, H.y + H.r); st.addColorStop(0, '#f4f7fc'); st.addColorStop(1, '#6a7488'); ctx.strokeStyle = st; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 7, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(dcScene(pr.heroBg || 0), H.x - H.r + 7, H.y - H.r + 7, (H.r - 7) * 2, (H.r - 7) * 2); ctx.restore();
  ['#ff4ad8', '#4ad8ff', '#4aff8a', '#ffb04a'].forEach((col, i) => { const a = Math.PI / 4 + i * Math.PI / 2, x = H.x + Math.cos(a) * (H.r - 2), y = H.y + Math.sin(a) * (H.r - 2); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 0.6; ctx.stroke(); });
  ctx.save(); ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 7, 0, Math.PI * 2); ctx.clip(); try { drawPlayerPreview(pr.cls, pr.look || {}, profileStats(pr).look, 'idle', 2, H.x, H.y + 16, 1.15, now, true); } catch (e) {} ctx.restore();
  const name = ((pr.look && pr.look.name) || 'HERO').toUpperCase(), w = dcHubW(pr), y = H.y + H.r - 8, pg = ctx.createLinearGradient(0, y, 0, y + 15); pg.addColorStop(0, '#4a2a14'); pg.addColorStop(1, '#1e0e06'); ctx.fillStyle = pg; rrect(ctx, H.x - w / 2, y, w, 15, 6); ctx.fill(); ctx.strokeStyle = goldFrameGrad(y, 15); ctx.lineWidth = 1.2; rrect(ctx, H.x - w / 2 + 0.5, y + 0.5, w - 1, 14, 6); ctx.stroke(); text(name, H.x, y + 7.5, '#ffffff', 7.5);
  for (let i = 0; i < 2; i++) { const B = dcHubBtn(pr, i), hov = hovered(B.x, B.y, B.w, B.h); ctx.fillStyle = hov ? '#5a4630' : '#302014'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); ctx.strokeStyle = hov ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 0.9; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke(); ctx.fillStyle = '#ffe9a8'; const cx = B.x + B.w / 2, cy = B.y + B.h / 2, s = i ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx + s * 2.6, cy); ctx.lineTo(cx - s * 2, cy - 3.4); ctx.lineTo(cx - s * 2, cy + 3.4); ctx.closePath(); ctx.fill(); }
}
function drawCircuitSlot(pr, i, c, now, sel, hov) {
  const R = dcRect(i), S = dcSlots()[i];
  if (c) { if (c.tier >= 6) drawWingPair(S.x, R.y + 16, c.tier >= 9 ? 'cosmic' : c.tier >= 8 ? 'gold' : 'whitegold', 14, 30, now, 1, c.tier >= 9); const si = pr.spells.indexOf(c.uid); drawTFCard(c, R.x, R.y - (hov ? 2 : 0), R.w, R.h, now, { sel: sel || hov, badge: si >= 0 ? 'QER'[si] : '' }); }
  else {
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, '#3e291a'); g.addColorStop(1, '#20150d'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill(); ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 2; rrect(ctx, R.x + 1, R.y + 1, R.w - 2, R.h - 2, 3); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, R.x + 3.5, R.y + 3.5, R.w - 7, R.h - 7, 2); ctx.stroke();
    // (no rune in an empty slot any more, 2026-11-13 the user: "remove the runes and the undefined": the list had ten runes for more
    // than ten slots, so the rest printed 'undefined')
  }
  if (sel) { ctx.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * Math.sin(now / 160)})`; ctx.lineWidth = 1.5; rrect(ctx, R.x - 2.5, R.y - 2.5, R.w + 5, R.h + 5, 4); ctx.stroke(); }
}
function drawCircuit(game, m, now) {
  const pr = game.profile, C = m.circuit, byId = id => pr.cards.find(c => c.uid === id), H = DC.hub, list = pickerList(pr, m), L = DC.L;
  drawSlatePage(PAGE_L); drawSlatePage(PAGE_R); pageHeader('MAGIC CIRCUIT', PAGE_L); ctx.drawImage(dcBackdrop(), 0, 0, VW, VH); dcDepth(now);
  for (let i = 0; i < dcSlots().length; i++) {   // the traces: dark while the place is empty, lit and running towards the hero with a card in it
    const c = byId(pr.deck[i]), pts = dcPath(i), col = c ? TF_RING[cardElement(c)] || '#c8c8d8' : '#523622';
    if (!c) { dcTrace(ctx, pts, col, 0.7); continue; }   // (an empty place: a faint dark thread)
    dcVein(ctx, pts, col, performance.now(), i); continue;   // (the live clock: the book can hold its cards still)
  }
  drawCircuitHub(game, now);
  for (let i = 0; i < dcSlots().length; i++) dcSlotBase(i, byId(pr.deck[i]), now);
  for (let i = 0; i < dcSlots().length; i++) { const R = dcRect(i); drawCircuitSlot(pr, i, byId(pr.deck[i]), now, C.cur === i, hovered(R.x, R.y, R.w, R.h)); }
  // the right page: your cards
  const P = DC.P; pageHeader(`YOUR DECK  ${pr.deck.length}/${deckMax(pr)}`, P);
  for (const ch of dcChips(pr)) { const on = (m.elFilter || null) === ch.id; ctx.fillStyle = on ? (ch.col ? hexA(ch.col, 0.35) : '#5a3e26') : '#2c1d12'; rrect(ctx, ch.x, ch.y, ch.w, ch.h, 3); ctx.fill(); ctx.strokeStyle = on ? (ch.col || '#ffd860') : '#5a4636'; ctx.lineWidth = 0.9; rrect(ctx, ch.x + 0.4, ch.y + 0.4, ch.w - 0.8, ch.h - 0.8, 3); ctx.stroke(); text(ch.label, ch.x + ch.w / 2, ch.y + 6.8, ch.col || (on ? '#ffe9a8' : '#b8a48a'), 6.5); }
  let hc = null;
  for (let i = 0; i < L.cols * L.rows; i++) {
    const j = C.scroll * L.cols + i, st = list[j], R = dcCell(i), hov = hovered(R.x, R.y, R.w, R.h), sel = C.list && C.lc === j; if (!st) { drawTFSlot(R.x, R.y, R.w, R.h, '', false, now); continue; }
    const si = st.cards.findIndex(x => pr.spells.includes(x.uid)), inDeck = st.cards.filter(x => pr.deck.includes(x.uid)).length, full = inDeck >= st.n; if (hov || sel) hc = st.c;
    drawTFCard(st.c, R.x, R.y - (hov ? 2 : 0), R.w, R.h, now, { sel: hov || sel, badge: si >= 0 ? 'QER'[pr.spells.indexOf(st.cards[si].uid)] : '', dim: full }); if (sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.strokeRect(R.x - 1.5, R.y - 1.5 - (hov ? 2 : 0), R.w + 3, R.h + 3); } if (st.n > 1) text(`×${st.n}`, R.x + R.w - 3, R.y + R.h - 16, '#ffe9a8', 5.8, 'right');
  }
  const rows = Math.ceil(list.length / L.cols); if (rows > L.rows) { const X = P.x + P.w - 8, Y = L.y, Hh = L.rows * (L.ch + L.gy) - L.gy; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(X, Y, 2.4, Hh); ctx.fillStyle = '#ffd27a'; ctx.fillRect(X, Y + Hh * C.scroll / rows, 2.4, Hh * L.rows / rows); }
  if (!list.length) text('No cards of this element', P.x + P.w / 2, L.y + 80, '#9aa4b8', 7.5);
  if (C.pass) {   // every passive the ten cards give, added up
    const Q = { x: P.x + 11, y: 84, w: P.w - 22, h: 196 }, L2 = dcPassives(pr); ctx.fillStyle = '#24180f'; rrect(ctx, Q.x, Q.y, Q.w, Q.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Q.y, Q.h); ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, Q.y + 0.5, Q.w - 1, Q.h - 1, 4); ctx.stroke();
    goldTitle('ALL PASSIVES COMBINED', P.x + P.w / 2, Q.y + 11, 8.5, now); if (!L2.length) petInk('No passives in this deck yet', P.x + P.w / 2, Q.y + 60, '#c8d0e0', 8, 'center', false);
    const rowH = Math.min(24, (Q.h - 26) / Math.max(1, L2.length)), two = rowH > 18; L2.forEach((e, i) => { const y = Q.y + 24 + i * rowH; if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(Q.x + 3, y - 1, Q.w - 6, rowH); } petInk(`${PASSIVES[e.id].name}${e.n > 1 ? ` ×${e.n}` : ''}`, Q.x + 8, y + rowH / 2 - 0.5 - (two ? 5 : 0), '#ffe9a8', 7.5, 'left'); petInk(PASSIVES[e.id].fmt(e.v) + (e.capped ? ' (MAX)' : ''), two ? Q.x + 8 : Q.x + Q.w - 8, y + rowH / 2 - 0.5 + (two ? 5 : 0), e.capped ? '#ffd23f' : '#9fd8ff', 7, two ? 'left' : 'right', false); });
    popupButton({ ...dcTakeBtn(), label: 'TAKE OUT', col: '#c8d0de' }, now); popupButton({ ...dcPassBtn(), label: 'PASSIVES [P]', primary: true, col: '#ffd860' }, now); popupButton({ ...dcCloseBtn(), label: 'BACK', col: '#c8d0de' }, now); text('P or Esc: back to your cards', VW / 2, 350, '#c9c1a8', 7); return;
  }
  // the card you point at, or the place's card
  const IY = DC.info, ib = { x: P.x + 12, y: IY, w: P.w - 24, h: 68 }; ctx.fillStyle = 'rgba(22,15,9,0.75)'; rrect(ctx, ib.x, ib.y, ib.w, ib.h, 4); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, ib.x + 0.4, ib.y + 0.4, ib.w - 0.8, ib.h - 0.8, 4); ctx.stroke();
  const shown = hc || byId(pr.deck[C.cur]), cx = P.x + P.w / 2;
  if (shown) { const sp = cardSpell(shown), pv = cardPassives(shown)[0]; text(`${cardName(shown)} · ${RANKS[shown.tier]}`, cx, IY + 11, rankColor(shown.tier), 8); if (sp) wrap(`${sp.name} (${ELEMENTS[sp.el].name}) · ${sp.stat ? sp.desc : `${sp.power} power`} · ${sp.mp} MP`, ib.w - 12, 7).slice(0, 2).forEach((s, i) => petInk(s, cx, IY + 24 + i * 9, '#f0c27a', 7, 'center', false)); if (pv) wrap(`${passiveName(pv)}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier))}`, ib.w - 12, 7).slice(0, 2).forEach((s, i) => petInk(s, cx, IY + 45 + i * 9, '#9fd8ff', 7, 'center', false)); }
  else { petInk(`Place ${C.cur + 1} is empty`, cx, IY + 26, '#f0e6d2', 9, 'center'); petInk('Tap a card to set it here', cx, IY + 44, '#c8d0e0', 8, 'center', false); }
  petInk(`Place ${C.cur + 1}`, ib.x + 4, IY + 62, '#ffe9a8', 6.5, 'left', false);
  const ask = m.circuit && m.circuit.allAsk > performance.now();
  popupButton({ ...dcTakeBtn(), label: 'TAKE OUT', danger: true, col: '#c8d0de' }, now); popupButton({ ...dcAllBtn(), label: ask ? 'SURE? CLICK' : 'UNEQUIP ALL', danger: true, col: ask ? '#ff9a8a' : '#c8d0de' }, now); popupButton({ ...dcPassBtn(), label: 'PASSIVES [P]', col: '#ffd860' }, now); popupButton({ ...dcCloseBtn(), label: 'CLOSE', col: '#c8d0de' }, now);
  text(C.list ? 'Arrows: choose · Enter: set · Esc: back to the board' : 'Arrows: place · Enter: cards · X: take out · B: background · P: passives · Q/E/R: spell key · Esc: close', VW / 2, 350, '#c9c1a8', 7);
}
// the deck's synergies on the Magic Circuit too (deckplus.js), on a small dark label under the hero
{
  const dc = drawCircuit;
  drawCircuit = (game, m, now) => {
    const r = dc(game, m, now), pr = game.profile; if (!pr || typeof deckSynergy !== 'function') return r;
    const L = deckSynText(deckSynergy(pr)), B = DC.B, t = L.length ? L.join(' · ') : 'no synergy yet';
    const sz = textW(t, 7) + 12 > B.w - 8 ? 6.5 : 7, tw = Math.min(B.w - 8, textW(t, sz) + 12), H = DC.hub, y = H.y + 50;   // (under the hero, in the ring's open middle: clear of every card)
    ctx.fillStyle = 'rgba(26,17,11,0.94)'; rrect(ctx, H.x - tw / 2, y - 7, tw, 14, 4); ctx.fill(); text(t, H.x, y, L.length ? '#ffd860' : '#c9c1a8', sz);
    return r;
  };
}

;
// ==== js/evilgate.js ====
'use strict';
// THE DARK TELEPORTER: now and then one tears open out in the zones and stays three minutes. Step on it and you are taken to a small dark court with one evil NPC and their familiar,
// both scaled to you. Beat them and they may drop buff cards (the Support cards): three giant cards appear, you take one, and you are sent back to where you stepped in.
// It runs on the Survival Rift's world (rifts.js), with w.rift.evil set. The Crooked Gate (sidequests.js) asks for three of them, and while it runs teleporters come twice as often.
const EVIL = { gap: [60000, 110000], chance: 0.35, life: 180000, near: 14, drop: 0.75, hp: 4, atk: 1.1, famHp: 1.5, famAtk: 0.3, tint: '#4a2080', col: '#c88aff', card: { w: 124, h: 178, y: 62, gap: 38 },
  names: ['Warlock Vane', 'Hexer Moll', 'Grave-Binder Ash', 'Cultist Sorrel', 'The Pale Tutor', 'Black Ilsa', 'Doctor Rue', 'Oathbreaker Kett', 'Mother Thorn', 'The Ember Monk'] };
function evilGateAt(w, x, y) { w.evilGate = { x, y, t: EVIL.life }; }
function evilGateTick(game, w, dt) {
  const p = w.player, G = w.evilGate;
  if (G) { G.t -= dt; if (G.t <= 0) { w.evilGate = null; return false; } if (!p.dead && Math.hypot(p.x - G.x, p.y - G.y) < EVIL.near) { enterEvil(game, G); return true; } return false; }
  if (w.evilT == null) w.evilT = rand(...EVIL.gap); if ((w.evilT -= dt) > 0) return false; w.evilT = rand(...EVIL.gap);
  const job = SIDE_QUESTS.some(Q => { const st = sqStep(game.profile, Q); return st && st.type === 'evil'; }); if (Math.random() >= EVIL.chance * (job ? 2 : 1)) return false;
  const here = regionOfX(p.x), R = here && here.zone >= 0 && Math.random() < 0.7 ? here : pick(REGIONS.filter(r => r.zone >= 0));
  for (let k = 0; k < 300; k++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || Math.hypot(x - p.x, y - p.y) < 80) continue;
    evilGateAt(w, x, y); game.toast(`A dark teleporter tore open in ${ZONES[R.zone].name}!`, EVIL.col); return false;
  }
  return false;
}
// the teleporter is the game's own door portal (object 244:0, the carved stone archway), its dark doorway filled with a slow violet whirl
const EVIL_DOOR = { obj: ['244', 0], dark: 40 };
let EVIL_DOOR_ART = null;
function evilDoorArt() {   // the archway, and a mask of its dark doorway (the near-black pixels), made once
  if (EVIL_DOOR_ART) return EVIL_DOOR_ART; const im = img(D.objects.img), B = D.objects.banks[EVIL_DOOR.obj[0]]; if (!im || !im.complete || !B) return null;
  const r = D.objects.frames[B.f[EVIL_DOOR.obj[1]]], [sx, sy, w, h] = r, frame = document.createElement('canvas'); frame.width = w; frame.height = h; const g = frame.getContext('2d'); g.drawImage(im, sx, sy, w, h, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), mask = document.createElement('canvas'); mask.width = w; mask.height = h; const m = mask.getContext('2d'), md = m.createImageData(w, h);
  for (let i = 0; i < id.data.length; i += 4) if (id.data[i + 3] > 200 && id.data[i] + id.data[i + 1] + id.data[i + 2] < EVIL_DOOR.dark) md.data[i + 3] = 255;
  m.putImageData(md, 0, 0);
  const whirl = document.createElement('canvas'); whirl.width = w; whirl.height = h;
  return (EVIL_DOOR_ART = { frame, mask, whirl, w, h });
}
function drawEvilGate(w, now) {
  const G = w.evilGate; if (!G) return; const k = 0.5 + 0.5 * Math.sin(now / 160), A = evilDoorArt();
  ctx.save();   // a dark violet pool at its foot (laid over the ground, not added as light: on bright grass that came out white)
  ctx.fillStyle = `rgba(40,10,80,${0.32 + k * 0.1})`; ctx.beginPath(); ctx.ellipse(G.x, G.y + 1, 22 + k * 2, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(170,90,255,${0.35 + k * 0.25})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(G.x, G.y + 1, 22 + k * 2, 6.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  if (A) {
    const x = Math.round(G.x - A.w / 2), y = Math.round(G.y + 3 - A.h), q = A.whirl.getContext('2d'), cx = A.w / 2, cy = A.h * 0.62;
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, A.w, A.h);   // the whirl, in whole pixels: a deep violet ground and two arms of light turning
    q.fillStyle = '#1a0630'; q.fillRect(0, 0, A.w, A.h);
    for (let n = 0; n < 90; n++) { const t = n / 90, a = t * Math.PI * 5 - now / 420 + (n % 2) * Math.PI, rr = 2 + t * 22; q.fillStyle = n % 2 ? `rgba(200,130,255,${0.9 - t * 0.6})` : `rgba(120,60,220,${0.9 - t * 0.5})`; q.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.8), 1, 1); }
    q.fillStyle = `rgba(255,230,255,${0.6 + k * 0.4})`; q.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
    q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0);
    ctx.drawImage(A.frame, x, y); ctx.drawImage(A.whirl, x, y);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';   // motes drifting up out of the doorway
  for (let i = 0; i < 6; i++) { const q = (now / 900 + i / 6) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.fillStyle = i % 2 ? '#ffffff' : EVIL.col; ctx.fillRect(G.x + Math.sin(i * 2.3) * 11, G.y - 10 - q * 48, 1.6, 1.6); } ctx.restore();
  text('Teleporter', G.x, G.y - (A ? A.h + 6 : 76), EVIL.col, 8);
}
// the court is the ranked arena's temple floor without its two pools: a copy of the map with the water paved over in the court's
// own floor tile and walkable (the pools read as a pond), made once
let EVIL_COURT = null;
function evilCourtMap() {
  if (EVIL_COURT) return EVIL_COURT; const M0 = MAPS.arena2, floor = groundTile('arena2'); if (floor == null) return M0;
  const M = Object.assign({}, M0, { ground: M0.ground.slice(), overlay: M0.overlay.slice(), solid: M0.solid.slice(), paved: new Set(), waterShapes: null });   // (the pools are painted again as shapes over the tiles: not here)
  for (let i = 0; i < M.w * M.h; i++) { const t = (M.ground[i] & 0xff) - 1; if (t < 0 || !(waterTile(M.tileset, t) || REF_FLAT_WATER.includes(t))) continue; M.ground[i] = floor + 1; M.overlay[i] = 0; M.solid[i] = 0; M.paved.add(i); }
  const ts = tilesetImg(M.tileset), tc = document.createElement('canvas'); tc.width = tc.height = T; const tg = tc.getContext('2d'), watery = t => { tg.clearRect(0, 0, T, T); tg.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); const d = tg.getImageData(0, 0, T, T).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (isWaterPx(d[k], d[k + 1], d[k + 2])) n++; return n > T * T * 0.2; };
  for (let i = 0; i < M.w * M.h; i++) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0 && !M.paved.has(i) && [1, -1, M.w, -M.w].some(d => M.paved.has(i + d)) && watery(t)) { M.ground[i] = floor + 1; M.overlay[i] = 0; M.solid[i] = 0; M.paved.add(i); } }   // (a pool's spout, half water: paved too)
  return (EVIL_COURT = M);
}
function enterEvil(game, G) {
  const outside = game.world, p = outside.player, pr = game.profile, R = regionOfX(G.x) || REGIONS.find(r => r.zone >= 0), Z = ZONES[Math.max(0, R.zone)], w = mapWorld('arena2'), name = pick(EVIL.names), who = pick(charList('n')), [sx, sy] = ARENA2.p1, [ex, ey] = ARENA2.p2;
  outside.evilGate = null; w.rift = { evil: true, zone: Math.max(0, R.zone), name, t: 1, kills: 0 }; w.name = 'The Dark Court'; const CM = evilCourtMap(); w.map = CM; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(CM, x, y); if (CM.paved) w.objects = w.objects.filter(o => !CM.paved.has(Math.floor(o.y / T) * CM.w + Math.floor(o.x / T))); w.bg = tintCanvas(tintCanvas(renderMapBg(CM), EVIL.tint), EVIL.tint);   // (whatever stood in the pools goes with them)
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx * T + 8 + (a === p ? 0 : rand(-14, 14)); a.y = sy * T + 8 + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  const m = makeMercenary(pr, p, ex * T + 8, ey * T + 8), S = charSrc(who.id), rec = charRec(S, charSeq(S, 'idle', 2)[0][0]);
  Object.assign(m, { hunter: false, boss: true, evil: true, charId: who.id, label: name, bank: partnerBank(who.id), h: rec[3], maxHp: Math.round(p.maxHp * EVIL.hp), atk: m.atk * EVIL.atk }); m.hp = m.maxHp;
  const f = makeMonster(pick(Z.mobs.filter(id => D.monsters[id])), Math.max(0, Math.min(9, Math.floor((pr.lv || 1) / 8))), m.x + 30, m.y + 16);
  Object.assign(f, { evil: true, label: `${name}'s Familiar`, scale: 1.3, aggro: true, home: { x: f.x, y: f.y }, maxHp: Math.round(p.maxHp * EVIL.famHp), atk: p.atk * EVIL.famAtk }); f.hp = f.maxHp;
  giveKit(m, pick(WILD_KITS)); m.label = name; m.wildKit = true;   // a boss's way of fighting, under their own name
  w.actors.push(m, f); w.player = p; w.portals = []; w.from = { x: G.x, y: G.y + 18 };
  w.onKill = q => onMonsterKill(game, w, q);
  w.onPlayerDown = () => { game.toast(`${name} laughs as you are thrown out.`, '#ff8a8a'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w; w.flash = { t: 0, dur: 700, col: '#a040ff' }; game.toast(`The teleporter pulled you into ${name}'s Dark Court! Beat ${name} and the familiar to get out.`, EVIL.col);
  w.rift.lines = [`My door caught another hunter!`, `Beat me and my pet, and I'll let you out.`]; w.rift.lineT = 600;   // (spoken in turn, evilTick)
}
// a frame in the court: once both have fallen, a moment for it to land, then the reward
function evilTick(game, w, dt) {
  const Rf = w.rift; if (Rf.failed) return;
  const boss = w.actors.find(a => a.evil && a.boss && !a.dead);   // the court's keeper says their lines one after another, in a bubble
  if (boss && boss.say && (boss.say.t -= dt) <= 0) boss.say = null;
  if (boss && Rf.lines && Rf.lines.length && !boss.say && (Rf.lineT -= dt) <= 0) { boss.say = { s: Rf.lines.shift(), t: 2800 }; Rf.lineT = 250; }
  if (!boss && w.actors.some(a => a.say && a.evil)) for (const a of w.actors) if (a.evil) a.say = null;
  if (Rf.won == null) { if (!w.actors.some(a => a.evil && !a.dead && !a.remove)) { Rf.won = 900; for (const d of w.drops) if (d.kind !== 'coin') game.pickup(d); w.drops = w.drops.filter(d => d.kind === 'coin'); } return; }
  if ((Rf.won -= dt) > 0 || Rf.paid) return; Rf.paid = true;
  const Z = ZONES[Rf.zone], pr = game.profile, gold = 300 * (Rf.zone + 1) + (pr.lv || 1) * 20; pr.gold = (pr.gold || 0) + gold; game.gainExp(killExp(Z.ranks[1]) * 12); bumpStat('evils'); questEvent(game, 'evil'); game.toast(`${Rf.name} is beaten! +${gold} G`, '#ffd23f'); game.save();
  if (Math.random() >= EVIL.drop) { game.toast('They dropped no cards. The court starts to fade.', '#c9c1a8'); w.leaveT = 1800; return; }
  game.openMenu({ type: 'evilpick', cards: evilCards(Z), cur: 1, t: 0 });
}
// three different kinds of buff card, a rank above the zone at best
function evilCards(Z) {
  const kinds = Object.keys(SUPPORT).sort(() => Math.random() - 0.5).slice(0, 3);
  return kinds.map(k => makeCard(`sup_${k}${Math.floor(Math.random() * 10)}`, Math.min(9, rollRank(Z) + (Math.random() < 0.3 ? 1 : 0))));
}
const evilRect = i => { const C = EVIL.card; return { x: VW / 2 - C.w / 2 + (i - 1) * (C.w + C.gap), y: C.y, w: C.w, h: C.h }; };
function evilTake(game, m, i) { const c = m.cards[i]; game.pickup({ kind: 'card', item: c, force: true }); game.closeMenu(); game.toast(`You took ${cardName(c)}. The others crumble to ash.`, '#ffd23f'); game.save(); exitRift(game); }
function updateEvilPick(game, m, dt) {
  m.t += dt; if (m.t < 500) return; const k = navInput(); if (k.l) m.cur = (m.cur + 2) % 3; if (k.r) m.cur = (m.cur + 1) % 3;
  for (let i = 0; i < 3; i++) { const R = evilRect(i); if (clicked(R.x, R.y, R.w, R.h)) { evilTake(game, m, i); return; } if (hovered(R.x, R.y, R.w, R.h)) m.cur = i; }
  if (k.ok) evilTake(game, m, m.cur);
}
function drawEvilPick(game, m, now) {
  ctx.fillStyle = 'rgba(8,2,18,0.86)'; ctx.fillRect(0, 0, VW, VH); const rays = ctx.createRadialGradient(VW / 2, 150, 20, VW / 2, 150, 300); rays.addColorStop(0, 'rgba(170,80,255,0.35)'); rays.addColorStop(1, 'rgba(170,80,255,0)'); ctx.fillStyle = rays; ctx.fillRect(0, 0, VW, VH);
  goldTitle('CHOOSE ONE', VW / 2, 26, 18, now); petInk('The other two crumble to ash', VW / 2, 45, '#d8c8f0', 9, 'center', false);
  m.cards.forEach((c, i) => {
    const R = evilRect(i), sel = m.cur === i, k = Math.min(1, m.t / (300 + i * 100)), s = 1 - (1 - k) * (1 - k), sp = cardSpell(c), rise = (1 - s) * 40, lift = sel ? 4 : 0; ctx.save(); ctx.globalAlpha = s;
    if (sel) { ctx.save(); ctx.shadowColor = TF_RING[cardElement(c)] || '#ffd860'; ctx.shadowBlur = 16 * RES; ctx.fillStyle = '#141822'; rrect(ctx, R.x, R.y + rise - lift, R.w, R.h, 8); ctx.fill(); ctx.restore(); }
    drawTFCard(c, R.x, R.y + rise - lift, R.w, R.h, now, { name: true, sel }); if (!sel) { ctx.fillStyle = 'rgba(6,2,14,0.3)'; rrect(ctx, R.x, R.y + rise, R.w, R.h, 8); ctx.fill(); }
    const cx = R.x + R.w / 2, ty = R.y + R.h + 12; text(`${cardName(c)} · ${rankStr(c)}`, cx, ty, rankColor(c.tier), 8.5); wrap(sp.desc || '', R.w + 26, 7.5).slice(0, 3).forEach((s2, j) => petInk(s2, cx, ty + 13 + j * 10, '#f0e6d2', 7.5, 'center', false)); ctx.restore();
  });
  petInk('←/→: choose · Enter or tap: take it', VW / 2, VH - 8, '#c9c1a8', 8, 'center', false);
}
function drawEvilOverlay(w, now) {
  const Rf = w.rift, tw = Math.max(150, textW(Rf.name, 9) + 30), x = VW / 2 - tw / 2; ctx.fillStyle = 'rgba(20,4,36,0.75)'; rrect(ctx, x, 8, tw, 26, 7); ctx.fill(); ctx.strokeStyle = EVIL.col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, 8.5, tw - 1, 25, 7); ctx.stroke();
  text(Rf.name, VW / 2, 16, '#ffffff', 9); text(Rf.won != null ? 'Beaten' : `${w.actors.filter(a => a.evil && !a.dead).length} left`, VW / 2, 27, EVIL.col, 6.5);
}

;
// ==== js/layerswords.js ====
'use strict';
// LAYER SWORDS: while the hero is LAYERED (transcended), three little swords of the layer's element hover behind them and,
// one after another, loop out through the nearest foe and back — like the Zenith's blades. Each pass nicks it for very
// little (12% of the hero's attack, in the layer's element); they are there for the look and a small steady chip.
const LSWORD = { n: 3, range: 160, fly: 520, rest: [260, 460], dmg: 0.12, trail: 6, fan: 0.5 };
const LSWORD_ART = {};
// the swords are the game's own sword icons (item icons 0-19, drawn on the diagonal, point up-right), one per layer in its colours
const LSWORD_ICON = { holy: 9, lightning: 4, fire: 17, water: 1, earth: 0, grass: 16, wind: 14, dark: 13 };
function lswordArt(el) {   // the icon at 2x, whole pixels; tilt turns it upright when drawn; with its dark silhouette for a drop shadow
  if (LSWORD_ART[el]) return LSWORD_ART[el];
  const b = D.icons.items, im = img(b.img), r = b.frames[LSWORD_ICON[el] ?? 4]; if (!im || !im.complete || !im.naturalWidth || !r) return lswordFallback();
  const k = 2, c = document.createElement('canvas'); c.width = r[2] * k; c.height = r[3] * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, c.width, c.height);
  const sh = document.createElement('canvas'); sh.width = c.width; sh.height = c.height; const q = sh.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(0,0,0,0.42)'; q.fillRect(0, 0, c.width, c.height);
  c.shadow = sh; c.tilt = -Math.PI / 4;
  return (LSWORD_ART[el] = c);
}
let LSWORD_BLANK = null;
const lswordFallback = () => LSWORD_BLANK || (LSWORD_BLANK = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }));   // (the icons not loaded yet: nothing, and no caching)
// draw a sword: its shadow a little down-right, then the sword turned on its long axis (spin: 1 face on, 0 edge on, below 0 the far face)
function swordBlit(im, x, y, rot, alpha, sc = 1, spin = 1) {
  const sx = Math.sign(spin || 1) * Math.max(0.22, Math.abs(spin)), w = im.width * sc, h = im.height * sc;
  const t = im.tilt || 0;   // (the icon lies on the diagonal: turned upright inside the spin, so it still spins along its blade)
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x) + 2 * sc, Math.round(y) + 3 * sc); ctx.rotate(rot); ctx.scale(sx, 1); ctx.rotate(t); if (im.shadow) ctx.drawImage(im.shadow, -w / 2, -h / 2, w, h); ctx.restore();
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.scale(sx, 1); ctx.rotate(t); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
// where a resting sword waits: on the FUSION CIRCLE behind the hero's back (the Layer sigil that stands up when C raises the Guardian
// Halo, drawLayerSigil), fanned round its upper rim, points out (2026-11-18, the user: "i meant the fusion circle that shows up
// after, so layer is used then fusion and swords fly from the circle behind the hero"). Only while that circle stands.
const lsigilCentre = (a, now) => ({ x: a.x + (a.lsigOff || 0), y: a.y - (a.z || 0) - LSIGIL.lift + Math.sin(now / 520) * 1.5 });
// (2026-11-18, the user: "swap swords to cards, the fusion card is what attacks not the swords"): what rests on the circle and flies
// out are the cards your fusion card was made from, each striking with its own spell (LCARD.k of its power, raised by attack like the
// Halo's fuel) in its own element.
// (2026-12-07, the user: "those cards only appear when 1 man army is trigered if not it just uses the basic skill of that fusion", BUILD IT):
// withHalo false: the Guardian Halo no longer brings the fusion card's cards out onto its circle; they come only with One Man Army
const LCARD = { k: 0.25, w: 12, h: 17, max: 4, withHalo: false };
const fusionParts = c => !c ? [] : c.fusion ? c.fusion.flatMap(x => x.fusion ? fusionParts(x) : [x]) : [c];
function lswordRest(a, i, now) {
  const n = (a.lswords && a.lswords.length) || LSWORD.n, c = lsigilCentre(a, now), th = -Math.PI / 2 + (i - (n - 1) / 2) * 0.8, R = LSIGIL.r + 9;
  return { x: c.x + Math.cos(th) * R * (a.lsigSq == null ? 1 : 0.55 + 0.45 * a.lsigSq), y: c.y + Math.sin(th) * R + Math.sin(now / 380 + i * 2) * 1.2, rot: (i - (n - 1) / 2) * 0.35 };   // (a card stands upright, tilted a little with its place in the fan)
}
function layerSwordsTick(world, a, dt) {
  if (a.kind !== 'player') return;
  if (!(a.transcend > 0) || a.dead) { a.lswords = null; a.lbeams = null; a.ghalo = null; return; }
  const now = performance.now();
  if (!a.lswords) { a.lswords = Array.from({ length: LSWORD.n }, (_, i) => ({ i, mode: 'rest', wait: 0, trail: [], intro: now + i * 70, cool: 0 })); a.lswordsOut = false; }   // (intro: they rise out of the hero, drawLayerSwords)
  if (a.fsword) { bigSwordTick(world, a, dt, now); return; }   // fused into the big sword (C): it fights alone until its fuel runs out
  for (const s of a.lswords) s.cool = Math.max(0, (s.cool || 0) - dt);
  if (a.ghalo) a.ghalo.cd = Math.max(0, a.ghalo.cd - dt);
  lswordsFly(world, a, dt, now);
  a.lbeams = (a.lbeams || []).filter(B => { B.t += dt; if (!B.hit && B.t >= B.delay + LBEAM.fly) { B.hit = true; const o = B.foe; if (!o.dead) dealDamage(world, a, o, B.dmg ? { base: B.dmg, el: layerPal(a).dmg, spell: true, status: true, pop: 160, push: 40 } : { base: (a.atk || 10) * LSWORD.dmg, el: layerPal(a).dmg, spell: true, plain: true, pop: 90 }); } return B.t < B.delay + LBEAM.fly + LBEAM.fade; });
}
// THE SWORDS FLY AGAIN (2026-11-18, the user: "magic circle has the swords that fly and hit the enemies, we had something like
// that"; the halo's beams had replaced them). Each sword rests in the fan behind the hero; when a foe is within LSWORD.range it
// loops out through it and home (lswordPos), nicking it once as it passes (LSWORD.dmg of attack, in the layer's element), then
// rests a moment. One sword leaves at a time; a basic attack sends every resting sword at once (fireLayerBeams).
function lswordLaunch(world, a, s, foe, now) {
  const r = lswordRest(a, s.i, now);
  Object.assign(s, { mode: 'fly', foe, u: 0, sx: r.x, sy: r.y, side: s.i % 2 ? 1 : -1, hit: false, trail: [] });
}
const LSFADE = 400;
function lswordsFly(world, a, dt, now) {
  if (a.fblade) return;
  // no fusion circle, no cards: when it ends they fade over LSFADE ms where they are (a flying one keeps drifting along its loop), then go
  // (2026-11-19: they used to vanish mid-flight)
  if (!a.ghalo || !LCARD.withHalo) {
    if (a.lswordsOut) {
      if (!a.lsFade) a.lsFade = now;
      for (const s of a.lswords) if (s.mode === 'fly') { s.u = Math.min(1, s.u + dt / LSWORD.fly); s.hit = true; const q = lswordPos(s, a, now); s.trail.unshift(q); s.trail.length = Math.min(s.trail.length, LSWORD.trail); }
      if (now - a.lsFade > LSFADE) { a.lswordsOut = false; a.lsFade = 0; for (const s of a.lswords) Object.assign(s, { mode: 'rest', trail: [], foe: null }); }
    }
    return;
  }
  a.lsFade = 0;
  if (!a.lswordsOut) { a.lswordsOut = true; const P = fusionParts(a.fusion).slice(0, LCARD.max); a.lswords = (P.length ? P : [null, null, null]).map((card, i) => ({ i, card, mode: 'rest', intro: now + 150 + i * 110, wait: 0, trail: [], cool: 0 })); }   // (the fusion card's cards come out of the circle as it appears)
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(a, o) < LSWORD.range).sort((p, q) => dist(a, p) - dist(a, q));
  for (const s of a.lswords) {
    if (s.mode === 'fly') {
      s.u += dt / LSWORD.fly;
      if (!s.hit && s.u >= 0.45) { s.hit = true; if (s.foe && !s.foe.dead) { const sp = s.card && cardSpell(s.card); dealDamage(world, a, s.foe, sp ? { base: sp.power * (1 + (a.atk || 10) / 40) * LCARD.k, el: sp.el, spell: true, plain: true, pop: 90 } : { base: (a.atk || 10) * LSWORD.dmg, el: layerPal(a).dmg, spell: true, plain: true, pop: 90 }); } }
      const q = lswordPos(s, a, now); s.trail.unshift(q); s.trail.length = Math.min(s.trail.length, LSWORD.trail);
      if (s.u >= 1) { s.mode = 'rest'; s.trail = []; s.foe = null; s.wait = now + LSWORD.rest[0] + Math.random() * (LSWORD.rest[1] - LSWORD.rest[0]); }
    }
  }
  if (!foes.length || a.lswords.some(s => s.mode === 'fly' && s.u < 0.3)) return;   // (one leaves at a time)
  const s = a.lswords.find(s => s.mode !== 'fly' && !(s.wait > now) && !(s.intro > now - 380)); if (!s) return;
  lswordLaunch(world, a, s, foes[s.i % foes.length], now);
}
// (old) THREE BEAMS OF LIGHT: with every basic attack while LAYERED (combat.js), each of the three beams behind the hero shoots a lance
// of light at a foe nearby (the nearest three, or all at the one), nicking it for 12% of the hero's attack in the layer's element
const LBEAM = { range: 170, fly: 110, fade: 260, cool: 380 };
function fireLayerBeams(world, a) {
  if (!a.lswords || a.fsword || !a.ghalo || !a.lswordsOut) return;
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(a, o) < LBEAM.range).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 3); if (!foes.length) return;
  const now = performance.now();
  a.lswords.forEach((s, k) => { if (s.mode === 'fly' || a.fblade) return; lswordLaunch(world, a, s, foes[k % foes.length], now); s.u = -k * 0.12; });   // (now: every resting sword flies, a beat apart)
}
// a flying sword's place on its loop: out from where it rested, through the foe and a little past, round and home
function lswordPos(s, a, now) {
  if (s.u < 0) { const r = lswordRest(a, s.i, now); return { x: r.x, y: r.y }; }
  const o = s.foe, r = lswordRest(a, s.i, now), tx = o ? o.x : r.x, ty = o ? o.y - (o.h || 26) * (o.scale || 1) * 0.45 : r.y;
  const dx = tx - s.sx, dy = ty - s.sy, len = Math.hypot(dx, dy) || 1, ax = dx / len, ay = dy / len, L = (len + 14) / 2, W = Math.max(10, L * 0.45) * s.side;
  const th = s.u * Math.PI * 2, cx = s.sx + ax * L, cy = s.sy + ay * L, home = Math.max(0, s.u - 0.8) / 0.2;   // (the last stretch eases into its resting place, which moves with the hero)
  const x = cx - ax * L * Math.cos(th) - ay * W * Math.sin(th), y = cy - ay * L * Math.cos(th) + ax * W * Math.sin(th);
  return { x: x + (r.x - s.sx) * home, y: y + (r.y - s.sy) * home };
}
// a small card in the world: the card's own mini face (drawCardFront), turned and spun on its upright axis (spin 1 face on)
function lcardBlit(c, x, y, rot, alpha, spin, now) {
  const w = LCARD.w, h = LCARD.h, sx = Math.sign(spin || 1) * Math.max(0.2, Math.abs(spin));
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.scale(sx, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w / 2 + 1.5, -h / 2 + 2, w, h);
  // (picture only, 2026-11-19, the user: "remove the letter from cards floating when using fusion"): a frame in the card's rank colour,
  // a dark face warmed by it, and the card's character filling it; no rank letter, name or numbers
  if (sx > 0) {
    // (then, the user: "the real card art but it doesn't have the rank on it": the game's own trading-card frame, without its rank)
    let ok = false; try { ok = typeof drawCardFrameArt === 'function' && drawCardFrameArt(c, -w / 2, -h / 2, w, h, now, { noRank: true, bare: true }); } catch (e) {}
    if (!ok) {   // (the frame art not loaded yet: the plain face)
      const face = ctx.createLinearGradient(0, -h / 2, 0, h / 2); face.addColorStop(0, '#4a3524'); face.addColorStop(1, '#1e140c');
      ctx.fillStyle = face; rrect(ctx, -w / 2, -h / 2, w, h, 2); ctx.fill();
      ctx.save(); rrect(ctx, -w / 2, -h / 2, w, h, 2); ctx.clip();
      try { monsterPreview(c.sp, -w / 2 + 1, -h / 2 + 1.5, w - 2, h - 3, c.tier || 0, 0, 'idle', 1); } catch (e) {}
      ctx.restore();
    }
  }
  else drawCardBack(-w / 2, -h / 2, w, h, now);
  ctx.restore();
}
function drawLayerSwords(a, now) {
  if (!a.lswords || !(a.transcend > 0)) return;
  drawLayerHalo(a, now);   // (the Guardian Halo's ring is drawn behind the hero instead: world.js, with the sigil)
  if (a.fsword) { drawBigSword(a, now); return; }
  if (a.fblade && performance.now() >= a.fblade.t0) { const e = performance.now() - a.fblade.t0; if (e < FBLADE.gather + FBLADE.merge + FBLADE.fall) return; }   // (while they are the Fusion Blade they are not behind you)
  const P = layerPal(a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const shaft = (x, y, h, wd, al) => {   // a soft column of light, bright in the middle
    const g = ctx.createLinearGradient(x - wd, 0, x + wd, 0); g.addColorStop(0, `rgba(${P.glow},0)`); g.addColorStop(0.5, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - wd, y - h / 2, wd * 2, h);
    ctx.fillStyle = `rgba(255,255,255,${al * 0.8})`; ctx.fillRect(Math.round(x) - 0.5, y - h / 2 + 2, 1, h - 4);
  };
  ctx.restore();
  const im = lswordArt(a.layerEl || 'holy');
  if (!a.lswordsOut || (!a.ghalo && !a.lsFade)) return;   // (out only while the fusion circle stands, or fading after it)
  const fadeK = a.lsFade ? Math.max(0, 1 - (now - a.lsFade) / LSFADE) : 1; ctx.save(); ctx.globalAlpha *= fadeK;
  for (const s of a.lswords) {
    const k = s.intro ? Math.max(0, Math.min(1, (now - s.intro) / 380)) : 1;
    if (s.mode === 'fly' && s.u >= 0) {
      const q = lswordPos(s, a, now), nx = lswordPos({ ...s, u: Math.min(1, s.u + 0.03) }, a, now), rot = Math.atan2(nx.y - q.y, nx.x - q.x) + Math.PI / 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 1; i < s.trail.length; i++) { ctx.strokeStyle = `rgba(${P.glow},${0.45 * (1 - i / s.trail.length)})`; ctx.lineWidth = 3 * (1 - i / s.trail.length) + 0.5; ctx.beginPath(); ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y); ctx.lineTo(s.trail[i].x, s.trail[i].y); ctx.stroke(); }
      ctx.restore();
      if (s.card) lcardBlit(s.card, q.x, q.y, now / 70 + s.i, 1, Math.cos(now / 55 + s.i), now); else swordBlit(im, q.x, q.y, rot, 1, 0.8, Math.cos(now / 60 + s.i));   // (a thrown card spins)
    } else {
      const r0 = lswordRest(a, s.i, now), c = lsigilCentre(a, now), r = { x: c.x + (r0.x - c.x) * k, y: c.y + (r0.y - c.y) * k };   // (sliding out of the circle's middle as they appear)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, 9); g.addColorStop(0, `rgba(${P.glow},${0.35 * k})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(r.x - 9, r.y - 9, 18, 18); ctx.restore();
      if (s.card) lcardBlit(s.card, r.x, r.y, r0.rot, k, 1, now); else swordBlit(im, r.x, r.y, r0.rot, k, 0.8, 1);
    }
  }
  ctx.restore();   // (the fade's save)
}
// THE HALO: a ring of light floating over the head while LAYERED, in the layer's colours, tilted like a disc and slowly glinting round
// a pixel ring, 11 x 4, one pixel thick: the far edge in the bright colour, the near edge in the body colour, outlined dark
const HALO_PX = ['..ooooooo..', '.o.......o.', '.o.......o.', '..ooooooo..'];
const haloTop = (a, now) => ({ x: Math.round(a.x) - 5, y: Math.round(a.y - a.z - (a.h || 28) * (a.scale || 1) + 1 + (Math.sin(now / 520) > 0.6 ? -1 : 0)) });
// the three lights on the halo, where the beams leave it: its left end, the middle of its far edge, its right end
function haloPoint(a, i, now) { const t = haloTop(a, now), [dx, dy] = [[1.5, 1.5], [5.5, 0.5], [9.5, 1.5]][i] || [5.5, 0.5]; return { x: t.x + dx, y: t.y + dy }; }
function drawLayerHalo(a, now) {
  const P = layerPal(a), { x, y } = haloTop(a, now);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x + 5.5, y + 2, 1, x + 5.5, y + 2, 9); g.addColorStop(0, `rgba(${P.glow},0.28)`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - 4, y - 7, 19, 18);
  ctx.globalCompositeOperation = 'source-over';
  const px = (cx, cy, c) => { ctx.fillStyle = c; ctx.fillRect(x + cx, y + cy, 1, 1); };
  HALO_PX.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'o') { for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const rr = r + dy, cc = c + dx; if (!(HALO_PX[rr] && HALO_PX[rr][cc] === 'o')) px(cc, rr, P.halo); } } });   // the dark outline
  HALO_PX.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'o') px(c, r, r === 0 ? P.inner : r === 3 ? P.body : P.bloom); });
  const k = Math.floor(now / 110) % 18, ring = [[2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 1], [9, 2], [8, 3], [7, 3], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 2], [1, 1]];   // the glint going round, a pixel at a time
  px(ring[k][0], ring[k][1], '#ffffff');
  ctx.restore();
}


// THE FUSION BLADE: picking the fusion card into a LAYERED skill. The swords leave the hero, gather high over the foe, spin
// together into one giant sword of the layer's element and plunge it down through them. All of the fusion card's power:
// a tenth from each sword as it passes the foe on the way up, the rest when the blade lands.
const FBLADE = { gather: 380, merge: 300, fall: 170, hold: 520, up: 74, scale: 2.2, small: 0.1 };
function fusionBlade(world, a, tp, target, total, delay) {
  const el = a.layerEl || 'holy', P = LAYER_ELS[el] || LAYER_ELS.holy, t0 = performance.now() + delay, F = FBLADE, land = delay + F.gather + F.merge + F.fall;
  a.fblade = { x: tp.x, y: tp.y, t0, el, from: (a.lswords || []).map((s, i) => lswordRest(a, i, t0)) };
  if (!a.fblade.from.length) a.fblade.from = [0, 1, 2].map(i => lswordRest(a, i, t0));
  for (const s of a.lswords || []) { s.mode = 'rest'; s.wait = land + F.hold + 200; s.trail = []; s.foe = null; }   // (their places are empty while they are the blade)
  a.fblade.from.forEach((_, i) => strike(world, a, tp.x, tp.y, 30, delay + F.gather * 0.7 + i * 40, { base: total * F.small, el: P.dmg, spell: true, plain: true }));
  strike(world, a, tp.x, tp.y, 64, land, { base: total * (1 - F.small * a.fblade.from.length), el: P.dmg, status: true, spell: true, launch: 300, pop: 260 });
  world.timers.push({ t: land, fn: () => {
    world.shake = Math.max(world.shake || 0, 7);
    world.rings.push({ x: tp.x, y: tp.y, r: 64, t: 0, col: P.mote }, { x: tp.x, y: tp.y, r: 36, t: -90, col: '#ffffff' });
    world.fx.push(fxAt(FX.EXPLODE + 2, tp.x, tp.y, 1.4, { filter: elementFilter(P.dmg) }));
    for (let i = 0; i < 16; i++) { const an = Math.random() * Math.PI * 2, v = rand(60, 150); world.particles.push({ x: tp.x, y: tp.y - 4, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6 - 40, t: 0, life: rand(350, 650), col: i % 2 ? P.mote : P.inner, size: 2, streak: true }); }
  } });
}
// one frame of it, in the world (lateDraw): where each sword is, then the big one
function drawFusionBlade(a, now) {
  const B = a.fblade; if (!B) return; const F = FBLADE, e = now - B.t0, end = F.gather + F.merge + F.fall + F.hold; if (e > end) { a.fblade = null; return; } if (e < 0) return;
  const im = lswordArt(B.el), P = LAYER_ELS[B.el] || LAYER_ELS.holy, gx = B.x, gy = B.y - F.up, n = B.from.length;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const blit = (img, x, y, rot, sc, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.drawImage(img, -img.width * sc / 2, -img.height * sc / 2, img.width * sc, img.height * sc); ctx.restore(); };
  const glow = (x, y, r, al) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
  if (e < F.gather) {   // out from the hero, through the foe, up to the gathering point
    const k = e / F.gather;
    B.from.forEach((f, i) => {
      const side = (i - (n - 1) / 2) * 26, mx = B.x + side * 0.4, my = B.y - 10, q = 1 - k;
      const x = q * q * f.x + 2 * q * k * mx + k * k * (gx + side * (1 - k * 0.6)), y = q * q * f.y + 2 * q * k * my + k * k * gy;
      const dx = 2 * q * (mx - f.x) + 2 * k * (gx + side - mx), dy = 2 * q * (my - f.y) + 2 * k * (gy - my);
      glow(x, y, 9, 0.5); blit(im, x, y, Math.atan2(dy, dx) + Math.PI / 2, 1, 1);
    });
  } else if (e < F.gather + F.merge) {   // a spinning ring that closes in, and the great blade growing out of it
    const k = (e - F.gather) / F.merge, rr = 22 * (1 - k);
    glow(gx, gy, 18 + 24 * k, 0.35 + 0.4 * k);
    B.from.forEach((_, i) => { const an = i / n * Math.PI * 2 + k * Math.PI * 3; blit(im, gx + Math.cos(an) * rr, gy + Math.sin(an) * rr * 0.6, an + Math.PI / 2, 1, 1 - k * 0.6); });
    blit(im, gx, gy, Math.PI, F.scale * (0.3 + 0.7 * k), k);
  } else {   // down it comes, point first, then it stands in the ground and fades
    const k = Math.min(1, (e - F.gather - F.merge) / F.fall), y = gy + (B.y - 24 - gy) * k * k, fade = Math.max(0, (e - F.gather - F.merge - F.fall) / F.hold);
    if (k < 1) for (let j = 1; j <= 4; j++) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(im, gx, y - j * 9, Math.PI, F.scale, 0.18 * (1 - j / 5)); ctx.restore(); }
    glow(gx, y, 30, 0.55 * (1 - fade)); blit(im, gx, y, Math.PI, F.scale, 1 - fade);
  }
  ctx.restore();
}

// THE POWER-UP: transforming should feel like power. While the circle charges the world dims, motes of the element stream in
// to the hero, a column of light thickens round them and the ground shakes harder; at the release a white flash, a beat of
// hit-stop, three shockwaves, speed lines, the column shooting up into the sky and the swords spinning out.
const LPOW = { release: 520, motes: 26 };
function layerPowerUp(world, a, C) {
  const L = layerPal(a), t0 = performance.now(); a.lpow = { t0, C };
  for (let k = 1; k <= 6; k++) world.timers.push({ t: C * k / 7, fn: () => { world.shake = Math.max(world.shake || 0, 0.6 + k * 0.45); } });   // the rumble builds
  world.timers.push({ t: C, fn: () => {
    if (a.dead) return;
    world.flash = { t: 0, dur: 300, col: '#ffffff' }; world.shake = Math.max(world.shake || 0, 4); world.hitStop = Math.max(world.hitStop || 0, 110);
    for (let k = 0; k < 3; k++) world.rings.push({ x: a.x, y: a.y, r: 40 + k * 34, t: -k * 80, col: k === 1 ? L.bloom : L.mote });
    for (let i = 0; i < 16; i++) { const an = Math.random() * Math.PI * 2, v = rand(70, 160); world.particles.push({ x: a.x, y: a.y - 16, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.65 - 30, t: 0, life: rand(300, 600), col: i % 3 ? L.mote : L.inner, size: rand(1.2, 2), drag: 0.92 }); }   // (look A: soft square motes, no streaks)
  } });
}
// a column of light standing on (x, base): soft across, and soft along its height too, swelling in from the ground and thinning
// away to nothing well before its top, so it never ends in a hard line against the sky (drawn in bands, 'lighter')
const LPOW_COL = document.createElement('canvas');
function lpowColumn(x, base, h, wd, rgb, al) {   // drawn whole on a scratch canvas and faded with a mask (bands laid over each other left bright seams)
  if (h < 2 || al <= 0) return; const W = Math.max(2, Math.ceil(wd * 2)), H = Math.ceil(h), c = LPOW_COL; c.width = W; c.height = H; const g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, W, 0); hg.addColorStop(0, `rgba(${rgb},0)`); hg.addColorStop(0.5, `rgba(${rgb},1)`); hg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = hg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, H, 0, 0); for (let i = 0; i <= 10; i++) { const v = i / 10, k = Math.min(1, v / 0.12) * Math.pow(1 - v, 1.6); vg.addColorStop(v, `rgba(0,0,0,${Math.min(1, k * 1.6)})`); }
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg; g.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = al; ctx.drawImage(c, Math.round(x - W / 2), Math.round(base - H)); ctx.restore();
}
function drawLayerPower(a, now) {
  const P = a.lpow; if (!P) return; const e = now - P.t0, C = P.C, end = C + LPOW.release; if (e > end) { a.lpow = null; return; } if (e < 0) return;
  const L = layerPal(a), hx = a.x, hy = a.y - 16, charge = Math.min(1, e / C), out = e > C ? (e - C) / LPOW.release : 0;
  ctx.save();
  // (look A: the Layer circle already dims the world, world.js; this second veil on top of it made the screen near black)
  ctx.globalCompositeOperation = 'lighter';
  // (2026-12-08, the user: "redesign the font used for layer its bad" "and effects", picked look A: a soft column of the element's
  // light on the hero, square pixel motes drifting up off the ground, and a thin double ring on the ground in the element's colours;
  // the streaks rushing in and the speed lines tearing out are gone)
  const mote = (x, y, s, col, al) => { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
  const rings = (rx, al) => {
    ctx.lineWidth = 1; ctx.globalAlpha = al; ctx.strokeStyle = L.edge; ctx.beginPath(); ctx.ellipse(hx, a.y + 2, rx, rx / 3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = al * 0.6; ctx.strokeStyle = L.inner; ctx.beginPath(); ctx.ellipse(hx, a.y + 2, rx + 6, (rx + 6) / 3, 0, 0, Math.PI * 2); ctx.stroke();
  };
  if (e <= C) {   // gathering: the column thickens, motes drift up off the ground round the hero, the double ring draws in tight
    lpowColumn(hx, a.y + 2, 80, 6 + 12 * charge, L.glow, 0.2 + 0.35 * charge);
    const n = Math.round(6 + 12 * charge);
    for (let i = 0; i < n; i++) {
      const q = ((now / 1400) + i * 0.618) % 1, sx = Math.sin(i * 12.9898) * 0.5, x = hx + sx * 36 + Math.sin(q * 5 + i) * 1.5, y = a.y + 2 - q * 64;
      mote(x, y, i % 4 === 0 ? 2 : 1, i % 3 ? L.mote : '#ffffff', (1 - q) * (0.5 + 0.5 * charge));
    }
    rings(34 - 10 * charge, 0.35 + 0.45 * charge);
  } else {   // the release: the column shoots into the sky, the double ring opens out and the motes rise faster, then all fade
    const f = 1 - out, up = Math.min(1, out * 3 + 0.3);   // the column shoots up past the top of the screen, fading into the sky long before its end
    lpowColumn(hx, a.y + 2, 420 * up, 20 * f + 5, L.glow, 0.6 * f);
    lpowColumn(hx, a.y + 2, 380 * up, 7 * f + 2, cssRgba(L.inner).slice(0, 3).join(','), 0.5 * f);   // (its core in the element's palest colour, not white)
    rings(24 + out * 70, 0.8 * f);
    for (let i = 0; i < 18; i++) {
      const q = Math.min(1, out * 1.6 + (i % 6) * 0.05), sx = Math.sin(i * 12.9898) * 0.5, x = hx + sx * 44, y = a.y - 4 - q * 90 - (i % 3) * 6;
      mote(x, y, i % 4 === 0 ? 2 : 1, i % 3 ? L.mote : '#ffffff', f * (1 - q * 0.6));
    }
  }
  ctx.restore();
}

// THE BIG SWORD (C while LAYERED, once a Layer): the three swords spiral together over the hero's head into one sword twice
// their size. The fusion card's energy is its fuel: the same total the fusion attack had (its power, raised by attack). Every
// strike burns BIGSWORD.spend of the fuel and deals that much, in the layer's element; empty, it splits back into three.
const BIGSWORD = { fuse: 420, scale: 1.6, range: 190, fly: 640, rest: [520, 760], spend: 0.12, trail: 7 };
// C9 (2026-11-27): fuseSwords() removed here, it was never called.
const bigRest = (a, now) => ({ x: a.x, y: a.y - 44 + Math.sin(now / 420) * 2, rot: 0 });
function bigSwordTick(world, a, dt, now) {
  const B = a.fsword, L = layerPal(a);
  if (B.mode === 'rest') {
    if ((B.wait -= dt) > 0) return;
    const o = nearestEnemy(world, a, BIGSWORD.range); if (!o) { B.wait = 200; return; }
    const r = bigRest(a, now); Object.assign(B, { mode: 'fly', u: 0, sx: r.x, sy: r.y, foe: o, side: B.side === 1 ? -1 : 1, hit: false });
    return;
  }
  B.u += dt / BIGSWORD.fly;
  if (!B.hit && B.u >= 0.5) {
    B.hit = true; const o = B.foe, spend = Math.min(B.fuel, B.max * BIGSWORD.spend);
    if (!o.dead) { B.fuel -= spend; dealDamage(world, a, o, { base: spend, el: L.dmg, spell: true, status: true, pop: 160, launch: 120, push: 30 }); world.rings.push({ x: o.x, y: o.y, r: 26, t: 0, col: L.mote }); world.shake = Math.max(world.shake || 0, 2); }
  }
  if (B.u >= 1) {
    if (B.fuel <= 0.5) {   // spent: it breaks back into the three
      world.rings.push({ x: a.x, y: a.y - 40, r: 30, t: 0, col: L.bloom });
      for (let i = 0; i < 14; i++) { const an = Math.random() * Math.PI * 2, v = rand(60, 140); world.particles.push({ x: a.x, y: a.y - 44, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, life: rand(300, 520), col: i % 2 ? L.mote : L.inner, size: 1.8, streak: true }); }
      floatText(world, a.x, a.y - 66, 'The blade splits apart', L.mote, 8);
      a.fsword = null; a.lswords = null; return;
    }
    Object.assign(B, { mode: 'rest', wait: rand(...BIGSWORD.rest), trail: [], foe: null });
  }
}
// where the big sword is on its swing: a wider loop than the small ones, through the foe and home
function bigPos(B, a, now) {
  const o = B.foe, r = bigRest(a, now), tx = o ? o.x : r.x, ty = o ? o.y - (o.h || 26) * (o.scale || 1) * 0.45 : r.y;
  const dx = tx - B.sx, dy = ty - B.sy, len = Math.hypot(dx, dy) || 1, ax = dx / len, ay = dy / len, L = (len + 22) / 2, W = Math.max(16, L * 0.55) * B.side;
  const th = B.u * Math.PI * 2, cx = B.sx + ax * L, cy = B.sy + ay * L, home = Math.max(0, B.u - 0.8) / 0.2;
  const x = cx - ax * L * Math.cos(th) - ay * W * Math.sin(th), y = cy - ay * L * Math.cos(th) + ax * W * Math.sin(th);
  return { x: x + (r.x - B.sx) * home, y: y + (r.y - B.sy) * home };
}
function drawBigSword(a, now) {
  const B = a.fsword, im = lswordArt(a.layerEl || 'holy'), P = layerPal(a), S = BIGSWORD.scale, e = now - B.t0;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const blit = (x, y, rot, al, sc = S, spin = B.mode === 'fly' ? Math.cos(now / 110) : Math.cos(now / 900)) => swordBlit(im, x, y, rot, al, sc, spin);
  const aura = (x, y, r, al) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
  const R = bigRest(a, now);
  if (e < BIGSWORD.fuse) {   // the fusing: the three swords spiral in over the head and the big one grows out of their light
    const k = e / BIGSWORD.fuse, rr = 18 * (1 - k);
    aura(R.x, R.y, 14 + 18 * k, 0.3 + 0.4 * k);
    for (let i = 0; i < 3; i++) { const an = i / 3 * Math.PI * 2 + k * Math.PI * 4; blit(R.x + Math.cos(an) * rr, R.y + Math.sin(an) * rr * 0.6, an + Math.PI / 2, 1 - k * 0.5, 1); }
    blit(R.x, R.y, 0, k, S * (0.4 + 0.6 * k));
    ctx.restore(); return;
  }
  let p = R, rot = 0;
  if (B.mode === 'fly') {
    p = bigPos(B, a, now); const last = B.trail[B.trail.length - 1]; rot = last ? Math.atan2(p.y - last.y, p.x - last.x) + Math.PI / 2 : 0;
    B.trail.push({ x: p.x, y: p.y, rot }); if (B.trail.length > BIGSWORD.trail) B.trail.shift();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; B.trail.forEach((q, k) => blit(q.x, q.y, q.rot, 0.1 + 0.28 * k / BIGSWORD.trail)); ctx.restore();
  } else {   // hovering: a shadow on the ground and a slow glint
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(Math.round(R.x), Math.round(a.y + 1), 7, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  aura(p.x, p.y, 22, 0.38 + 0.12 * Math.sin(now / 240));
  blit(p.x, p.y, rot, 1);
  if (B.mode === 'rest') {   // its fuel: a thin bar under the hilt, in the layer's colours
    const w = 26, x = Math.round(R.x - w / 2), y = Math.round(R.y + im.height * S / 2 + 3), k = Math.max(0, B.fuel / B.max);
    ctx.fillStyle = 'rgba(10,8,20,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, 4); ctx.fillStyle = P.body; ctx.fillRect(x, y, Math.round(w * k), 2); ctx.fillStyle = P.inner; ctx.fillRect(x, y, Math.round(w * k), 1);
  }
  ctx.restore();
}

// THE GUARDIAN HALO (C while LAYERED, once a Layer): the halo throws a ring of light round the hero, fuelled by the fusion card's
// energy (its power, raised by attack). While it holds, it takes the next hit whole, answers with a big lance of light at whoever
// threw it (a fifth of the full fuel, burnt from it), and needs a moment to come back; when the fuel is gone it fades.
const GHALO = { cd: 1400, spend: 0.2 };
function raiseGuardianHalo(world, a) {
  if (a.ghalo || !(a.transcend > 0)) return;
  const card = a.fusion, fuel = fusionPower(card) * (1 + (a.atk || 10) / 40), L = layerPal(a);
  a.fusionUsed = true; a.ghalo = { fuel, max: fuel, cd: 0, t0: performance.now(), flash: 0 };
  world.rings.push({ x: a.x, y: a.y - 14, r: 26, t: 0, col: L.mote }, { x: a.x, y: a.y - 14, r: 18, t: -90, col: L.inner });
  world.spellName = { str: 'GUARDIAN HALO — ' + card.name.toUpperCase(), col: L.inner, t: 1500, team: a.team, big: true };
}
function guardianBlock(world, att, def, opts) {
  const G = def.ghalo; if (!G || G.cd > 0 || !(def.transcend > 0)) return false;
  const L = layerPal(def), spend = Math.min(G.fuel, G.max * GHALO.spend);
  G.cd = GHALO.cd; G.flash = performance.now(); G.fuel -= spend;
  floatText(world, def.x, def.y - 50, 'BLOCKED', L.inner, 9); world.rings.push({ x: def.x, y: def.y - 14, r: 22, t: 0, col: L.inner });
  const foe = att && att !== def && !att.dead && (att.kind === 'monster' || att.kind === 'player') ? att : null;
  if (foe) { const h = haloPoint(def, 1, performance.now()); (def.lbeams = def.lbeams || []).push({ i: 1, t: 0, delay: 60, x0: h.x, y0: h.y, foe, hit: false, dmg: spend, big: true }); }
  if (G.fuel <= 0.5) { def.ghalo = null; floatText(world, def.x, def.y - 62, 'The halo dims', L.mote, 8); }
  return true;
}
function drawGuardianHalo(a, now) {
  const G = a.ghalo, L = layerPal(a), ready = G.cd <= 0, f = Math.max(0, 1 - (now - G.flash) / 300), cx = a.x, cy = a.y - 13, rx = 15, ry = 19;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.6 + 0.4 * Math.sin(now / 240), al = (ready ? 0.45 + 0.25 * pulse : 0.15) + 0.6 * f;   // the ring round the hero: bright when it can take a hit, faint while it recovers, flaring when it blocks
  const g = ctx.createRadialGradient(cx, cy, rx * 0.6, cx, cy, ry + 3); g.addColorStop(0, `rgba(${L.glow},0)`); g.addColorStop(0.8, `rgba(${L.glow},${al * 0.35})`); g.addColorStop(1, `rgba(${L.glow},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(${L.glow},${al})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 3; k++) { const an = now / 700 + k * Math.PI * 2 / 3; ctx.fillStyle = `rgba(255,255,255,${ready ? 0.9 : 0.35})`; ctx.fillRect(Math.round(cx + Math.cos(an) * rx) - 0.5, Math.round(cy + Math.sin(an) * ry) - 0.5, 2, 2); }   // three motes circling on it
  ctx.restore();
  const t = haloTop(a, now), w = 11, k2 = Math.max(0, G.fuel / G.max);   // its fuel: a pixel bar just over the halo
  ctx.fillStyle = 'rgba(10,8,20,0.8)'; ctx.fillRect(t.x - 1, t.y - 4, w + 2, 3); ctx.fillStyle = L.body; ctx.fillRect(t.x, t.y - 3, Math.round(w * k2), 1);
}
// THE LAYER SIGIL: while the Guardian Halo is up (fusion, C), the Layer's rainbow magic circle (the one drawn on the ground
// when you transform: rings, a seven-point star, runes) stands upright behind your back, turning slowly and bobbing.
// Drawn before the hero's sprite (world.js), so it is always behind you.
const LSIGIL = { r: 18, lift: 33, alpha: 0.95, side: 12, edge: 0.6 };   // (edge: how wide it looks seen from the side)   // (smaller, its lower edge at your waist and its top just over your head: it stands behind your back, not round you)
// BEHIND YOUR BACK, WHICHEVER WAY YOU FACE (2026-11-19, the user: "the fusion circle when walking isn't behind the hero when walking
// a different direction"): facing left or right it slides LSIGIL.side px to the side your back is on (eased, so turning doesn't snap
// it); facing away from the camera your back is toward us, so it is drawn over you (world.js), lighter and without its dark disc so
// you still show through. lsigilBack: { off: its x offset now, front: drawn over the hero }.
function lsigilBack(a, now) {
  const d = DV[a.dir] || [0, 1], want = -d[0] * LSIGIL.side, t = now - (a.lsigT || now); a.lsigT = now;
  const k = Math.min(1, t / 120), sq = d[0] ? LSIGIL.edge : 1;   // (sideways the disc is seen edge-on: a narrow oval)
  a.lsigOff = a.lsigOff == null ? want : a.lsigOff + (want - a.lsigOff) * k;
  a.lsigSq = a.lsigSq == null ? sq : a.lsigSq + (sq - a.lsigSq) * k;
  return { off: a.lsigOff, sq: a.lsigSq, front: d[1] < 0 };
}
function drawLayerSigil(a, y, now) {
  const prev = CIRCLE_TINT; CIRCLE_TINT = null;   // (the full rainbow, as on the transformation's ground circle)
  const B = lsigilBack(a, now), x = a.x + B.off, cy = y - LSIGIL.lift + Math.sin(now / 520) * 1.5, R = LSIGIL.r;
  ctx.save(); ctx.filter = 'none';
  if (!B.front) {   // a dark disc behind it, so it glows on any ground (not over your back: you'd vanish behind it)
    const bg = ctx.createRadialGradient(x, cy, R * 0.3, x, cy, R * 1.25); bg.addColorStop(0, 'rgba(8,4,18,0.75)'); bg.addColorStop(0.8, 'rgba(8,4,18,0.6)'); bg.addColorStop(1, 'rgba(8,4,18,0)');
    ctx.fillStyle = bg; ctx.save(); ctx.translate(x, cy); ctx.scale(B.sq, 1); ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter';
  drawGroundCircle(ctx, x, cy, R * B.sq, R, now, B.front ? LSIGIL.alpha * 0.6 : LSIGIL.alpha);
  ctx.restore(); CIRCLE_TINT = prev;
}

;
// ==== js/durability.js ====
'use strict';
// GEAR DURABILITY: every piece of gear wears down in fights. The weapon loses a little with every blow you land, and a random
// piece you wear loses a little with every blow you take (more for a heavy one). At 0 it is BROKEN: it stays on you but gives
// only half its stats (and none of its bonus passives) until it is mended. Any Smith in town mends it for gold (the REPAIR tab),
// more for higher ranks. LIST2 decision 6 (gentle, 2026-11-28): wear in fights is a third of what it was (hit 0.35, hurt 0.6,
// heavy 0.12 before), and broken gear keeps half its stats (it used to give nothing: defs.js profileStats skips it; wrapped below).
// A fall out in the Wilds wears the gear you are wearing down (gearLossOnDeath, below); nothing is destroyed.
// g.dur = what is left (missing on older gear = full); its most is gearDurMax(g).
const DUR = { base: 120, perTier: 30, hit: 0.35 / 3, hurt: 0.6 / 3, heavy: 0.12 / 3, warn: 0.2, cost: 1.4, brokenKeep: 0.5 };
const gearDurMax = g => DUR.base + (g.tier || 0) * DUR.perTier;
const gearDur = g => (g.dur == null ? gearDurMax(g) : g.dur);
const gearBroken = g => g.dur != null && g.dur <= 0;
function gearWearOne(game, g, n) {
  if (!g || gearBroken(g)) return; const was = gearDur(g), max = gearDurMax(g);
  g.dur = Math.max(0, was - n);
  if (g.dur <= 0) { game.toast(`${g.name} is broken: it gives half its stats until a Smith in town mends it`, '#ffb07a'); game.refreshPlayer(); }
  else if (was > max * DUR.warn && g.dur <= max * DUR.warn) game.toast(`${g.name} is badly worn (${Math.ceil(g.dur)}/${max})`, '#ffb07a');
}
// LIST2 decision 6: broken gear keeps half its stats. defs.js profileStats skips a piece at dur 0, so for that one call each broken
// piece the hero wears stands in as unbroken with its stats halved and no bonus passives, then is put back exactly as it was
// (try/finally; nothing saves in between).
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const swap = [];
    if (pr && pr.eq && Array.isArray(pr.gear)) {
      for (const s of GEAR_SLOTS) {
        const g = pr.gear.find(q => q.uid === pr.eq[s]);
        if (!g || !gearBroken(g) || !g.stats) continue;
        const half = {};
        for (const k in g.stats) { const v = g.stats[k]; half[k] = typeof v !== 'number' ? v : Number.isInteger(v) ? Math.round(v * DUR.brokenKeep) : Math.round(v * DUR.brokenKeep * 10) / 10; }
        swap.push({ g, stats: g.stats, dur: g.dur, bonus: g.bonus, hadBonus: Object.prototype.hasOwnProperty.call(g, 'bonus') });
        g.stats = half; g.dur = 1; g.bonus = [];
      }
    }
    try { return base(pr, ...rest); }
    finally { for (const S of swap) { S.g.stats = S.stats; S.g.dur = S.dur; if (S.hadBonus) S.g.bonus = S.bonus; else delete S.g.bonus; } }
  };
}
// LIST2 decision 6: the item line says what a broken piece still does (defs.js gearLines wrote "BROKEN — mend it at a Smith")
{ const base = gearLines; gearLines = (...a) => base(...a).map(t => (t === 'BROKEN — mend it at a Smith' ? 'BROKEN: half stats until a Smith mends it' : t)); }
// a blow landed or taken by the hero (dealDamage, after the damage is known)
function gearWear(world, att, def, dmg) {
  const game = window.GAME; if (!game || !game.profile || !game.world || !world.overworld && !world.cave && !world.rift) return;
  const pr = game.profile, worn = s => pr.gear.find(g => g.uid === pr.eq[s]);
  if (att && att.kind === 'player' && att === world.player) gearWearOne(game, worn('weapon'), DUR.hit);
  if (def && def.kind === 'player' && def === world.player && dmg > 0) {
    const slots = GEAR_SLOTS.filter(s => s !== 'weapon' && worn(s)); if (!slots.length) return;
    gearWearOne(game, worn(pick(slots)), DUR.hurt + DUR.heavy * Math.min(10, dmg / Math.max(1, def.maxHp) * 100));
  }
}
// the repair bill for one piece: what is missing, times its rank
const repairCost = g => Math.ceil((gearDurMax(g) - gearDur(g)) * DUR.cost * ((g.tier || 0) + 1));
function repairRows(game) {
  const pr = game.profile, worn = new Set(Object.values(pr.eq || {})), list = pr.gear.filter(g => gearDur(g) < gearDurMax(g)).sort((a, b) => gearDur(a) / gearDurMax(a) - gearDur(b) / gearDurMax(b));
  const all = list.reduce((s, g) => s + repairCost(g), 0), rows = [];
  if (list.length > 1) rows.push({ all: true, icon: null, name: `Mend everything (${list.length} pieces)`, sub: 'Every worn or broken piece back to full', right: `${all} G`, price: all });
  for (const g of list) rows.push({ mend: g, icon: g.icon, name: `${g.name}${gearBroken(g) ? '  · BROKEN' : ''}`, sub: `${SLOT_LABEL[g.slot]}${worn.has(g.uid) ? ' · worn' : ' · in your bag'} · ${Math.ceil(gearDur(g))}/${gearDurMax(g)}`, right: `${repairCost(g)} G`, price: repairCost(g), col: gearBroken(g) ? '#ff8a7a' : rankColor(g.tier) });
  for (const r of rows) r.rightCol = (pr.gold || 0) >= r.price ? '#ffd23f' : '#8a6a4a';
  return rows;
}
function repairPick(game, r) {
  const pr = game.profile; if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${r.price} G)`, '#ff8a8a'); return; }
  pr.gold -= r.price; const list = r.all ? pr.gear.filter(g => gearDur(g) < gearDurMax(g)) : [r.mend];
  for (const g of list) g.dur = gearDurMax(g);
  game.toast(r.all ? `Everything mended for ${r.price} G` : `${r.mend.name} mended for ${r.price} G`, '#8fffd0'); game.refreshPlayer(); game.save();
}
// fallen in the Wilds: all you wear and carry breaks and is gone. A NEW HERO'S GRACE (as for their partner, heropartner.js):
// below Lv 10 a fall only wears each piece down by a quarter of its durability, so learning to fight can't strip you bare.
const DEATH_GRACE = { lv: 10, wear: 0.25 };
// A GENTLE FALL (2026-11-27, the user chose "durability only"): at every level a fall now only wears the gear you are wearing
// down by DEATH_WEAR of its durability (it can reach 0, BROKEN, and a Smith mends it); nothing is destroyed, and the bag is
// untouched. (It used to shatter everything worn and the whole bag from Lv 10.)
const DEATH_WEAR = 0.35;
function gearLossOnDeath(game) {
  const pr = game.profile; if (!pr || !pr.gear.length) return;
  const worn = new Set(Object.values(pr.eq || {}));
  let broke = 0;
  for (const g of pr.gear) { if (!worn.has(g.uid)) continue; g.dur = Math.max(0, Math.round(gearDur(g) - gearDurMax(g) * DEATH_WEAR)); if (g.dur <= 0) broke++; }
  game.toast(broke ? `Your gear is worn from the fall: ${broke} piece${broke === 1 ? '' : 's'} broke. A Smith can mend them.` : 'Your gear is a little worn from the fall. A Smith can mend it.', '#ffd0a0');
  game.refreshPlayer(); game.save();
}

;
// ==== js/raidcards.js ====
'use strict';
// RAID BOSSES AND THEIR CARDS (data only, so cards.html can read it with defs.js; the raids themselves are in raids.js).
// The first five are Zenonia 1 bosses the world never met (char/031-034, 036; tools/build_raid_bosses.py). Seven more were
// added on 2026-11-07, again art neither game ever put in front of a player: Zenonia 1's chest mimic (char/035) and
// Zenonia 2's ice dragon, golden mask, night fiend, clockwork spider, ember imp and demon lord (char/050, 052-055, 057;
// tools/build_raid_bosses2.py). Ordered by level: the haul's gold grows with the place in this list.
const RAIDS = [
  { id: 'mimic',   sp: 'r035',  name: 'The Gilded Mimic',     lv: 55, el: 'earth',     tint: '#3a2a08', col: '#ffd23f', h: 40,  scale: 2.2,  hp: 35, atk: 0.075 },
  { id: 'wyvern',  sp: 'r031',  name: 'Skyrender Wyvern',     lv: 60, el: 'fire',      tint: '#5a1a0a', col: '#ff8a3a', h: 120, scale: 1.0,  hp: 40, atk: 0.08 },
  { id: 'imp',     sp: 'rz055', name: 'Pyrewing, the Ember Imp', lv: 62, el: 'fire',   tint: '#4a1406', col: '#ff7a2a', h: 99,  scale: 1.0,  hp: 42, atk: 0.085 },
  { id: 'claw',    sp: 'r032',  name: 'Umbral Grasp',         lv: 65, el: 'dark',      tint: '#302014', col: '#b07aff', h: 60,  scale: 1.6,  hp: 45, atk: 0.09 },
  { id: 'spider',  sp: 'rz054', name: 'Clockwork Arachnis',   lv: 68, el: 'lightning', tint: '#2c1d12', col: '#bfe8ff', h: 91,  scale: 1.0,  hp: 50, atk: 0.095 },
  { id: 'wyrm',    sp: 'r034',  name: 'Terra Wyrm Gorvath',   lv: 70, el: 'earth',     tint: '#3a2208', col: '#e0a050', h: 110, scale: 1.0,  hp: 55, atk: 0.10 },
  { id: 'fiend',   sp: 'rz053', name: 'The Nightwing Fiend',  lv: 75, el: 'dark',      tint: '#20150d', col: '#7a9aff', h: 99,  scale: 1.0,  hp: 60, atk: 0.105 },
  { id: 'seraph',  sp: 'r036',  name: 'The Fallen Seraph',    lv: 80, el: 'holy',      tint: '#4a311f', col: '#ffe9a8', h: 90,  scale: 1.2,  hp: 65, atk: 0.11 },
  { id: 'oni',     sp: 'rz052', name: 'The Golden Oni Mask',  lv: 85, el: 'holy',      tint: '#2a2008', col: '#ffd860', h: 75,  scale: 1.4,  hp: 72, atk: 0.115 },
  { id: 'maw',     sp: 'r033',  name: 'Oblivion, the Horned Maw', lv: 90, el: 'dark',  tint: '#200818', col: '#ff6ad0', h: 130, scale: 0.9,  hp: 80, atk: 0.12 },
  { id: 'glacier', sp: 'rz050', name: 'Kaltheim, the Glacial Wyrm', lv: 95, el: 'ice', tint: '#302014', col: '#9fe8ff', h: 143, scale: 0.42, hp: 90, atk: 0.125, add: 'rz051' },
  { id: 'lord',    sp: 'rz057', name: 'Azgaroth, the Demon Lord', lv: 99, el: 'dark',  tint: '#200810', col: '#ff4a6a', h: 109, scale: 0.55, hp: 100, atk: 0.13 },
  // THE SECRET 13TH (2026-11-26): Zenonia 2's hooded sage (char/056, a shadow form and clones; tools/build_raid_bosses2.py),
  // the one who called the Demon Lord up. Hidden on the Raid Herald's board until Azgaroth's card is in your collection
  // (secret: the species to own; raids.js raidSecretOpen). Lv 99 like the Demon Lord, tougher still.
  { id: 'sage',    sp: 'rz056', name: 'Velmoth, the Hollow Sage', lv: 99, el: 'dark', tint: '#1a0c24', col: '#c9a8ff', h: 40,  scale: 2.2,  hp: 115, atk: 0.135, secret: 'rz057' },
];
// the cards: SSS-only bosses with signature skills (sx), long cooldowns and heavy MP, and a passive to match
const RAID_SPELLS = {
  r031: { n: 'Skyrender Descent', a: 'pillar', el: 'fire',  sig: 'brutal', d: 'The Wyvern dives out of the sky three times down a line of fire, then crashes in a firestorm', short: 'Skyrender Descent: the Wyvern dives three times through your foe and lands in a firestorm.' },
  r032: { n: 'Grasp of the Abyss', a: 'nova', el: 'dark',  sig: 'vamp',   d: 'Shadow claws tear up under six foes at once, drain them, and drag them together', short: 'Grasp of the Abyss: claws rise under six foes, drain their life and drag them together.' },
  r034: { n: 'Wyrmquake',          a: 'quake', el: 'earth', sig: 'unstop', d: 'The Wyrm bursts out of the ground ahead: a long fault of spikes that hurls everything skyward', short: 'Wyrmquake: the Wyrm erupts ahead, a long fault of spikes that hurls foes skyward.' },
  r036: { n: 'Seraphic Judgment',  a: 'rain', el: 'holy',  sig: 'regen',  d: 'The Seraph spreads its wings: you are healed a quarter and shielded, and eight lances of light fall on your foes', short: 'Seraphic Judgment: heal a quarter, a brief shield, and eight lances of light on your foes.' },
  r033: { n: 'Oblivion Maw',       a: 'nova', el: 'dark',  sig: 'last',   d: 'The Horned Maw looms over your foe: five pillars of white fire, then it devours everything in a great ring', short: 'Oblivion Maw: the Maw looms over your foe, five white pillars, then it devours everything around.' },
  r035:  { n: 'Treasure Bite',     a: 'nova', el: 'earth', sig: 'crit',   d: 'The Mimic hops at your foe three times, each landing a bite, and the last bursts in a shower of gold', short: 'Treasure Bite: three hops and bites at your foe, the last in a burst of gold.' },
  rz055: { n: 'Cinder Swarm',      a: 'rain', el: 'fire',  sig: 'burst',  d: 'The Imp beats its burning wings: ten embers rain on your foes and the ground under them catches fire', short: 'Cinder Swarm: ten falling embers on your foes, setting them alight.' },
  rz054: { n: 'Arc Lattice',       a: 'nova', el: 'lightning', sig: 'swift', d: 'The Arachnis spins a web of lightning: a bolt leaps from foe to foe through up to six of them, twice', short: 'Arc Lattice: lightning leaps foe to foe through six of them, twice.' },
  rz053: { n: 'Nightfall Rend',    a: 'nova', el: 'dark',  sig: 'evade',  d: 'Night falls round you and the Fiend swoops through four foes in turn, then the dark closes in a ring', short: 'Nightfall Rend: the Fiend swoops through four foes, then a ring of night.' },
  rz052: { n: 'Thousand-Eye Glare', a: 'pillar', el: 'holy', sig: 'frenzy', d: 'The Golden Mask opens its three eyes over your foe: three beams sweep down and a pillar of gold crashes after', short: 'Thousand-Eye Glare: three golden beams on your foe, then a pillar of gold.' },
  rz050: { n: 'Absolute Zero',     a: 'quake', el: 'ice',  sig: 'hide',   d: 'Kaltheim breathes winter: a ring of ice spikes round your foe freezes everything in it, then shatters', short: 'Absolute Zero: a ring of ice round your foe that freezes, then shatters.' },
  rz057: { n: 'Abyssal Dominion',  a: 'nova', el: 'dark',  sig: 'thorns', d: 'The Demon Lord rises behind you: six pillars of dark fire round your foe, then a crushing ring that pulls them in', short: 'Abyssal Dominion: six dark pillars round your foe, then a crushing ring.' },
  rz056: { n: 'Hollow Eclipse',    a: 'nova', el: 'dark',  sig: 'mana',   d: 'The Hollow Sage steps out of your shadow and splits in three round your foe: each casts a bolt of night, then the three fold into one quiet ring of dark', short: 'Hollow Eclipse: three shadow Sages round your foe, three bolts of night, then a ring of dark.' },
};
for (const R of RAIDS) {
  const S = RAID_SPELLS[R.sp];
  SPECIES[R.sp] = { name: R.name, raid: true, hp: 400, dmg: 30, spd: 30, sig: S.sig, trait: 'Raid Sovereign',
    spell: { n: S.n, a: S.a, el: S.el, fx: FX.HOLY, icon: 31, sx: 'raid_' + R.id, mp: 45, cd: 14000, d: S.d, short: S.short, always: true } };
}
// RAID MINIONS with cards of their own: Kaltheim's frost claws (Zenonia 2 char/051) crawl out in its raid instead of shadow
// claws (raids.js raidTick, R.add). A normal monster card, any rank, found by beating them.
SPECIES.rz051 = { name: 'Frost Claw', hp: 60, dmg: 14, spd: 40, sig: 'frost', spell: { n: 'Rime Grasp', a: 'nova', el: 'ice', fx: FX.ICE, icon: 23, d: 'Frost claws burst up round you, chilling everything close' } };

;
// ==== js/raids.js ====
'use strict';
// RAIDS: the end game. Twelve bosses (and a secret thirteenth, the Hollow Sage, once the Demon Lord's card is yours) no player ever met in Zenonia 1 or 2 (the list and their cards: raidcards.js)
// wait behind the Raid Herald by the Hearthvale fountain. A raid is one boss in a sealed arena, scaled to you and far beyond
// anything in the Wilds: health set from YOUR attack so a fight takes about two and a half minutes (more for the later
// bosses), a fixed defence so better gear and cards really do end it sooner, a blow that takes 5-8% of your health, every
// Guardian's hazards at once (the Sovereign's kit, faster), shadow claws crawling out every 25 s, and after four minutes it
// ENRAGES (triple damage). (Before 2026-11-26 it had 35-100x your health and a defence that copied your attack: too hard.)
// Beat it and it pays like nothing else: its own card (SSS, often SSS+, always SSS+ the first time), two SSS pieces of gear,
// a fortune in gold and summon coins. The full haul once a day per boss; after that a clear pays a tenth.
// Each raid card carries the boss's own signature skill, cast with its own spectacle (raidSkill, from castSpell).
// (RAIDS, RAID_SPELLS and the raid cards' SPECIES now live in raidcards.js, loaded before this file)
const RAID = { enrage: 240000, adds: 25000, nAdds: 3, haste: 1.3, gold: 20000, coins: 8, sssPlus: 0.25, again: 0.1,
  fight: 140, dps: 1.4, def: 9 * 1.5 * 1.25, hit: 0.62, addHp: 1, minHp: 6 };
// the boss's health: about RAID.fight seconds of your hits through its fixed defence (RAID.dps of your attack a second,
// counting skills and the game's other soaks: measured 2026-11-26, a plain hit lands for about 0.36x your attack, so
// RAID.dps 1.4 is about 450 plain hits for the Mimic: some 2.5 min of plain swings, less with skills), more for the later bosses (the square root of R.hp / 35: 1x for the Mimic, 1.7x for the Demon Lord)
function raidBossHp(p, R) {
  const through = (p.atk || 10) * 100 / (100 + RAID.def * 4), grow = Math.sqrt(R.hp / 35);
  return Math.round(Math.max(p.maxHp * RAID.minHp, through * RAID.dps * RAID.fight * grow));
}
const raidOf = id => RAIDS.find(R => R.id === id);
const raidState = pr => pr.raids || (pr.raids = {});

// ---- the Raid Herald's board
function raidMenu() { return { type: 'raid', cur: 0, scroll: 0 }; }
// a secret raid (R.secret: the species whose card opens it) stays off the board until that card is in your collection
// (cards or Storage); once seen it stays open for good (pr.raidSecret), even if the card is later discarded
function raidSecretOpen(game, R) {
  const pr = game.profile, got = pr.raidSecret = pr.raidSecret || {};
  if (got[R.id]) return true;
  if (typeof setOwned !== 'function' || !setOwned(pr).has(R.secret)) return false;
  got[R.id] = true; game.toast(`A thirteenth name appears on the Herald's board: ${R.name}`, R.col); game.save(); return true;
}
function raidRows(game) {
  const pr = game.profile, S = raidState(pr), today = dayNo();
  return RAIDS.filter(R => !R.secret || raidSecretOpen(game, R)).map(R => {
    const s = S[R.id] || {}, open = (pr.lv || 1) >= R.lv, paid = s.day === today;
    return { card: { sp: R.sp, tier: 9 }, name: R.name, sub: (R.secret ? 'SECRET · ' : '') + (!open ? `Opens at level ${R.lv}` : `Lv ${R.lv}+ · ${s.clears || 0} clears${s.best ? ` · best ${(s.best / 1000).toFixed(0)} s` : ''}${paid ? ' · today\'s haul taken' : ' · full haul today'}`),
      right: open ? 'ENTER' : '🔒', rightCol: open ? R.col : '#7a7080', col: R.col, R };
  });
}
function updateRaidMenu(game, m) {
  const rows = raidRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const r = rows[m.cur]; if (!r) return;
  if ((game.profile.lv || 1) < r.R.lv) { game.toast(`${r.R.name} will not answer until you reach level ${r.R.lv}`, '#ff9a7a'); return; }
  game.closeMenu(); enterRaid(game, r.R);
}
function drawRaidMenu(game, m, now) {
  const n = raidsBeaten(game.profile), all = RAIDS.filter(R => !R.secret).length;
  panelMenu(m, { title: 'THE RAID HERALD', rows: raidRows(game), info: `Raid bosses beaten: ${n} / ${all}${n >= all ? ' · RAID MASTER' : ''} · its card, SSS gear and a fortune for the victor`, keys: '↑↓ choose · Enter: enter the raid · Esc: close' }, now);
}
// RAID TITLES (2026-11-26): what comes after the raids. Earned like every title (titles.js checks prog), worn for passives.
//   Raid Hunter (EPIC) beat 3 different raid bosses · Raid Master (LEGENDARY) beat all twelve · Hollow Bane (MYTHIC) beat the secret Hollow Sage
const raidsBeaten = pr => RAIDS.filter(R => !R.secret && ((raidState(pr)[R.id] || {}).clears || 0) > 0).length;
for (const [id, name, tier, how, prog, pas] of [
  ['raidhunter', 'Raid Hunter', 3, 'Beat 3 different raid bosses', pr => [raidsBeaten(pr), 3], ['brutal', 'hide', 'crit', 'unstop']],
  ['raidmaster', 'Raid Master', 4, 'Beat all twelve raid bosses', pr => [raidsBeaten(pr), RAIDS.filter(R => !R.secret).length], ['brutal', 'crit', 'hide', 'vamp', 'last']],
  ['hollowbane', 'Hollow Bane', 5, 'Beat the secret thirteenth raid boss', pr => [((raidState(pr).sage || {}).clears || 0) > 0 ? 1 : 0, 1], ['brutal', 'crit', 'mana', 'hide', 'evade', 'last']],
]) { const t = { id, name, tier, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }

// ---- into the arena
function enterRaid(game, R) {
  const outside = game.world, p = outside.player, pr = game.profile, w = mapWorld('arena2'), [sx, sy] = ARENA2.p1, [ex, ey] = ARENA2.p2;
  // the way back out: where you stood, taken BEFORE the party moves into the arena (2026-11-30: it was read after the move,
  // so a win, a Hall of Echoes run too, sent you to the arena's own spot in the overworld: the sea off the far west edge)
  const from = { x: p.x, y: p.y + 18 };
  w.rift = { raid: R.id, t: RAID.enrage, addT: RAID.adds, start: performance.now() }; w.name = R.name;
  if (typeof evilCourtMap === 'function') { const CM = evilCourtMap(); w.map = CM; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(CM, x, y); if (CM.paved) w.objects = w.objects.filter(o => !CM.paved.has(Math.floor(o.y / T) * CM.w + Math.floor(o.x / T))); w.bg = renderMapBg(CM); }
  w.bg = tintCanvas(tintCanvas(w.bg, R.tint), R.tint);
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx * T + 8 + (a === p ? 0 : rand(-14, 14)); a.y = sy * T + 8 + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  const m = makeMonster(R.sp, 9, (sx + ex) / 2 * T + 8, (ey - 4) * T + 8);
  Object.assign(m, { boss: true, raid: R.id, heavy: true, aggro: true, label: R.name, h: R.h, scale: R.scale, home: { x: m.x, y: m.y },
    maxHp: raidBossHp(p, R), atk: p.maxHp * R.atk * RAID.hit, def: RAID.def, spd: 46, spell: cardSpell({ sp: R.sp, tier: 9 }) });
  m.hp = m.maxHp; m.ai.cast = 6000;
  giveKit(m, 'sovereign'); m.label = R.name; m.kitHaste = RAID.haste;
  w.actors.push(m); w.player = p; w.portals = []; w.from = from; w.raidBoss = m;
  w.onKill = q => onMonsterKill(game, w, q);
  w.onPlayerDown = () => { game.toast(`${R.name} stands over you. The raid is lost.`, '#ff8a8a'); w.leaveT = 1800; w.rift.failed = true; };
  game.outside = outside; game.world = w;
  w.flash = { t: 0, dur: 900, col: R.col }; w.shake = 8;
  game.toast(`RAID: ${R.name}. Four minutes before it enrages. Good luck, hunter.`, R.col);
}
// a frame in the raid: shadow claws crawl out on a timer, the enrage, and the haul when it falls
function raidTick(game, w, dt) {
  const Rf = w.rift, R = raidOf(Rf.raid), m = w.raidBoss; if (Rf.failed || Rf.done) return;
  if (!m || m.dead) { Rf.done = true; raidReward(game, w, R); w.leaveT = 4500; return; }
  if (Rf.t > 0) { Rf.t -= dt; if (Rf.t <= 0) { m.atk *= 3; m.kitHaste = RAID.haste * 1.6; w.flash = { t: 0, dur: 700, col: '#ff2a2a' }; w.shake = 10; game.toast(`${R.name} ENRAGES — triple damage!`, '#ff5a5a'); } }
  if ((Rf.addT -= dt) <= 0) {
    Rf.addT = RAID.adds; const p = w.player, sp = R.add && D.monsters[R.add] ? R.add : R.sp === 'r032' ? pick(ZONES[3].mobs.filter(id => D.monsters[id])) : 'r032';
    for (let i = 0; i < RAID.nAdds; i++) {
      const an = Math.random() * Math.PI * 2, s = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(sp, 8, s.x, s.y);
      Object.assign(a, { aggro: true, raidAdd: true, home: { x: s.x, y: s.y }, maxHp: Math.round(p.maxHp * RAID.addHp), atk: p.maxHp * 0.04, scale: sp === 'r032' ? 1 : sp === 'rz051' ? 0.6 : a.scale });
      a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s.x, y: s.y, r: 18, t: -i * 80, col: R.col });
    }
    game.toast(sp === 'rz051' ? 'Frost claws claw up out of the ice' : 'Shadow claws crawl out of the dark', sp === 'rz051' ? '#9fe8ff' : '#c89aff');
  }
}
function raidReward(game, w, R) {
  const pr = game.profile, S = raidState(pr), s = S[R.id] || (S[R.id] = { clears: 0 }), first = !s.clears, today = dayNo(), full = s.day !== today, ms = performance.now() - w.rift.start;
  s.clears++; s.best = s.best ? Math.min(s.best, ms) : ms; if (full) s.day = today;
  for (const d of w.drops) if (d.kind !== 'coin') game.pickup(d); w.drops = [];
  const k = full ? 1 : RAID.again, i = RAIDS.indexOf(R), gold = Math.round(RAID.gold * (1 + i * 0.5) * k);
  pr.gold = (pr.gold || 0) + gold; for (let n = 0; n < Math.round(RAID.coins * k); n++) pickCoin(game);
  if (full) {
    const tier = first || Math.random() < RAID.sssPlus ? 9 : 8;
    game.pickup({ kind: 'card', item: makeCard(R.sp, tier), force: true });
    for (let n = 0; n < 2; n++) game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 8, pr.cls) });
    game.toast(`${R.name} FALLS! Its card (${RANKS[tier]}), two SSS pieces and ${gold.toLocaleString('en-US')} G`, '#ffd23f');
  } else game.toast(`${R.name} falls again: ${gold.toLocaleString('en-US')} G (the full haul returns tomorrow)`, '#ffd23f');
  game.gainExp(killExp(9) * 40); w.flash = { t: 0, dur: 1200, col: '#ffffff' }; game.save();
}
// the raid's banner: the boss's name, the enrage clock and how many times it has fallen
function drawRaidOverlay(w, now) {
  const Rf = w.rift, R = raidOf(Rf.raid), secs = Math.max(0, Rf.t / 1000), rage = Rf.t <= 0 && !Rf.done;
  ctx.save(); ctx.fillStyle = 'rgba(14,4,20,0.78)'; rrect(ctx, VW / 2 - 90, 8, 180, 34, 8); ctx.fill();
  ctx.strokeStyle = rage ? '#ff3a3a' : R.col; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 89.5, 8.5, 179, 33, 8); ctx.stroke(); ctx.restore();
  text(`RAID · ${R.name.toUpperCase()}`, VW / 2, 16, R.col, 7);
  text(Rf.done ? 'VICTORY' : rage ? 'ENRAGED' : `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, VW / 2, 31, rage ? `rgba(255,${80 + 60 * Math.sin(now / 90)},80,1)` : '#ffffff', 13);
}

// ---- the cards' signature skills (castSpell, any caster: you, or the boss itself)
// (2026-11-26: each skill also plays effects from the free packs, xf_*: tools/build_extra_fx.py; the user chose them for the raid cards)
function raidSkill(world, a, sp, base, opts, tp) {
  const R = RAIDS.find(q => 'raid_' + q.id === sp.sx); if (!R) return false;
  const col = R.col, big = (str) => { world.spellName = { str, col, t: 1800, team: a.team, big: true }; };
  const fx = (k, x, y, s, o) => { const f = vfxAt(k, x, y, s, o); if (f) world.fx.push(f); return f; };
  const show = (dx, dy, dur, delay = 0, sc) => world.summons.push({ sp: R.sp, x: tp.x + dx, y: tp.y + dy, dir: dirTo(-dx || 1, -dy || 0), t: -delay, dur, pal: 0, team: a.team, glow: true, scale: sc });
  a.castLen = 700; a.invuln = Math.max(a.invuln || 0, 800); world.shake = Math.max(world.shake || 0, 6);
  world.rings.push({ x: a.x, y: a.y, r: 46, t: 0, col }, { x: a.x, y: a.y, r: 28, t: -100, col: '#ffffff' });
  switch (R.id) {
    case 'wyvern': {   // three dives down a line through the foe, then the firestorm
      big('SKYRENDER DESCENT'); const ang = Math.atan2(tp.y - a.y, tp.x - a.x);
      for (let k = 0; k < 3; k++) {
        const x = tp.x + Math.cos(ang) * (k - 1) * 40, y = tp.y + Math.sin(ang) * (k - 1) * 26, dl = 250 + k * 260;
        world.fx.push(fxAt(FX.METEOR, x, y, 1.2, { delay: dl, filter: elementFilter('fire') })); fx('ex_meteor_strike', x, y, 0.9, { delay: dl }); fx('xf_gv_firebomb', x, y, 0.9, { delay: dl + 90 });
        strike(world, a, x, y, 40, dl + 120, opts({ base: base * 0.55, launch: 260, pop: 200 }));
      }
      show(0, -40, 1100, 100); world.timers.push({ t: 1150, fn: () => { world.flash = { t: 0, dur: 500, col: '#ff8a3a' }; world.shake = 9; } });
      world.fx.push(fxAt(FX.EXPLODE + 2, tp.x, tp.y, 2.2, { delay: 1100 })); fx('xf_phoenix', tp.x, tp.y - 8, 1, { delay: 1060 }); strike(world, a, tp.x, tp.y, 90, 1200, opts({ base: base * 1.2, launch: 320, pop: 260, push: 90 }));
      return true;
    }
    case 'claw': {   // claws under six foes at once, a drain, and everything dragged together
      big('GRASP OF THE ABYSS');
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 220).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 6);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      foes.forEach((o, k) => {
        const dl = 120 + k * 90; world.summons.push({ sp: R.sp, x: o.x, y: o.y + 4, dir: 2, t: -dl, dur: 800, pal: 0, team: a.team, glow: true });
        world.fx.push(fxAt(FX.VORTEX, o.x, o.y, 1.1, { delay: dl, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', o.x, o.y, 0.9, { delay: dl + 60 });
        strike(world, a, o.x, o.y, 30, dl + 200, opts({ base: base * 0.7, pop: 160, status: true }));
        if (o.kind) world.timers.push({ t: dl + 260, fn: () => { if (!o.dead) { o.x += (tp.x - o.x) * 0.6; o.y += (tp.y - o.y) * 0.6; } } });
      });
      world.timers.push({ t: 800, fn: () => { if (!a.dead) heal(world, a, Math.round(base * 0.25 * foes.length)); } });
      return true;
    }
    case 'wyrm': {   // a long fault of spikes ahead, and the Wyrm bursting out along it
      big('WYRMQUAKE'); const d = DV[a.dir], ang = Math.atan2(tp.y - a.y, tp.x - a.x), ux = Math.cos(ang), uy = Math.sin(ang);
      for (let k = 0; k < 8; k++) {
        const x = a.x + ux * (24 + k * 22), y = a.y + uy * (24 + k * 15), dl = 140 + k * 70;
        world.fx.push(fxAt(FX.SPIKE, x, y, 1.3, { delay: dl, filter: elementFilter('earth') })); world.fx.push(fxAt(FX.ROCKS, x, y, 0.9, { delay: dl + 40 })); if (k % 2 === 0) fx('xf_hit_big', x, y - 6, 0.9, { delay: dl + 50 });
        strike(world, a, x, y, 26, dl + 60, opts({ base: base * 0.45, launch: 340, pop: 220 }));
      }
      world.summons.push({ sp: R.sp, x: a.x + ux * 110, y: a.y + uy * 80, dir: dirTo(ux, uy), t: -300, dur: 1000, pal: 0, team: a.team, glow: true });
      world.timers.push({ t: 700, fn: () => { world.shake = 10; } });
      return true;
    }
    case 'seraph': {   // the wings spread: a heal and a shield for the caster, and eight lances of light
      big('SERAPHIC JUDGMENT'); world.summons.push({ sp: R.sp, x: a.x, y: a.y - 30, dir: 2, t: -50, dur: 1300, pal: 0, team: a.team, glow: true });
      heal(world, a, Math.round(a.maxHp * 0.25)); a.invuln = Math.max(a.invuln, 2500); fx('ex_level_up_pillar', a.x, a.y, 1.0, {});
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 240);
      for (let k = 0; k < 8; k++) {
        const o = foes.length ? foes[k % foes.length] : null, x = (o ? o.x : tp.x) + rand(-16, 16), y = (o ? o.y : tp.y) + rand(-10, 10), dl = 300 + k * 110;
        fx('ex_holy_impact_large', x, y, 0.7, { delay: dl }); fx('xf_magic_holy', x, y - 6, 0.8, { delay: dl + 60 }); world.bolts.push({ x1: x, y1: y - 120, x2: x, y2: y, t: -dl, dur: 220, seed: Math.random() * 1000, w: 2.4, col: '#fff4c8' });
        strike(world, a, x, y, 26, dl + 100, opts({ base: base * 0.4, pop: 180, status: true }));
      }
      return true;
    }
    case 'maw': {   // the Maw over the foe, five white pillars, then it devours the ring round it
      big('OBLIVION MAW'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 50, dir: 2, t: -50, dur: 1700, pal: 0, team: a.team, glow: true });
      for (let k = 0; k < 5; k++) {
        const an = k / 5 * Math.PI * 2, x = tp.x + Math.cos(an) * 48, y = tp.y + Math.sin(an) * 30, dl = 350 + k * 120;
        fx('ex_level_up_pillar', x, y, 0.9, { delay: dl }); fx('xf_magic_arcane', x, y - 8, 0.9, { delay: dl + 80 }); strike(world, a, x, y, 26, dl + 150, opts({ base: base * 0.45, pop: 200 }));
      }
      world.timers.push({ t: 1300, fn: () => { world.flash = { t: 0, dur: 600, col: '#ff6ad0' }; world.shake = 12; world.rings.push({ x: tp.x, y: tp.y, r: 110, t: 0, col: '#ff6ad0' }, { x: tp.x, y: tp.y, r: 70, t: -80, col: '#ffffff' }); } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 2.6, { delay: 1250, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 110, 1350, opts({ base: base * 1.4, launch: 300, pop: 280, push: 120, status: true }));
      return true;
    }
    // ---- the seven added on 2026-11-07 (raidcards.js)
    case 'mimic': {   // three hops at the foe, a bite on each landing, the last bursting in gold
      big('TREASURE BITE');
      for (let k = 0; k < 3; k++) {
        const x = tp.x + rand(-10, 10), y = tp.y + rand(-6, 6), dl = 150 + k * 280;
        world.summons.push({ sp: R.sp, x, y: y - 10, dir: 2, t: -dl, dur: 300, pal: 0, team: a.team, glow: true, scale: 2.2 });
        world.fx.push(fxAt(FX.ROCKS, x, y, 0.8, { delay: dl + 200 })); fx('xf_hit_big', x, y - 6, 0.9, { delay: dl + 200 }); strike(world, a, x, y, 28, dl + 220, opts({ base: base * 0.4, pop: 160 }));
      }
      world.fx.push(fxAt(FX.HOLY, tp.x, tp.y, 1.6, { delay: 1000, filter: elementFilter('earth') })); fx('xf_boom_gold', tp.x, tp.y - 8, 1.3, { delay: 1000 }); fx('xf_coin', tp.x, tp.y - 16, 1, { delay: 1050 }); world.rings.push({ x: tp.x, y: tp.y, r: 60, t: -1000, col: col });
      strike(world, a, tp.x, tp.y, 60, 1050, opts({ base: base * 0.9, launch: 260, pop: 220 }));
      return true;
    }
    case 'imp': {   // ten embers rain on the foes, setting them alight
      big('CINDER SWARM'); show(0, -30, 900, 0);
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 230);
      for (let k = 0; k < 10; k++) {
        const o = foes.length ? foes[k % foes.length] : null, x = (o ? o.x : tp.x) + rand(-20, 20), y = (o ? o.y : tp.y) + rand(-12, 12), dl = 250 + k * 90;
        world.fx.push(fxAt(FX.METEOR, x, y, 0.6, { delay: dl, filter: elementFilter('fire') })); fx('xf_gv_firebomb', x, y, 0.7, { delay: dl + 80 }); strike(world, a, x, y, 22, dl + 100, opts({ base: base * 0.32, pop: 140, status: true }));
      }
      return true;
    }
    case 'spider': {   // a bolt leaping foe to foe through six of them, twice
      big('ARC LATTICE'); show(0, -20, 1000, 0);
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 240).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 6);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      for (let pass = 0; pass < 2; pass++) {
        let from = { x: a.x, y: a.y - 20 };
        foes.forEach((o, k) => {
          const dl = 200 + pass * 650 + k * 80;
          world.bolts.push({ x1: from.x, y1: from.y, x2: o.x, y2: o.y - 8, t: -dl, dur: 200, seed: Math.random() * 1000, w: 2, col: '#bfe8ff' });
          world.fx.push(fxAt(FX.LIGHTNING, o.x, o.y, 0.8, { delay: dl })); fx('xf_gv_lightning', o.x, o.y, 0.8, { delay: dl }); strike(world, a, o.x, o.y, 22, dl + 40, opts({ base: base * 0.3, pop: 150, status: pass === 1 }));
          from = { x: o.x, y: o.y - 8 };
        });
      }
      return true;
    }
    case 'fiend': {   // night falls, the Fiend swoops through four foes, then a ring of night
      big('NIGHTFALL REND'); world.flash = { t: 0, dur: 500, col: '#0a0a20' };
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 230).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 4);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      foes.forEach((o, k) => {
        const dl = 200 + k * 220; world.summons.push({ sp: R.sp, x: o.x, y: o.y - 6, dir: 2, t: -dl, dur: 380, pal: 0, team: a.team, glow: true });
        world.fx.push(fxAt(FX.VORTEX, o.x, o.y, 0.9, { delay: dl + 100, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', o.x, o.y, 1, { delay: dl + 60 }); strike(world, a, o.x, o.y, 28, dl + 150, opts({ base: base * 0.45, pop: 180 }));
      });
      world.rings.push({ x: a.x, y: a.y, r: 100, t: -1100, col }); strike(world, a, a.x, a.y, 100, 1200, opts({ base: base * 0.6, push: 90, status: true }));
      return true;
    }
    case 'oni': {   // three golden beams sweep down on the foe, then a pillar of gold
      big('THOUSAND-EYE GLARE'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 60, dir: 2, t: -50, dur: 1500, pal: 0, team: a.team, glow: true, scale: 1.4 });
      for (let k = 0; k < 3; k++) {
        const x = tp.x + (k - 1) * 22, dl = 350 + k * 180;
        world.bolts.push({ x1: tp.x + (k - 1) * 10, y1: tp.y - 70, x2: x, y2: tp.y, t: -dl, dur: 260, seed: Math.random() * 1000, w: 3, col: '#ffd860' });
        fx('ex_holy_impact_large', x, tp.y, 0.7, { delay: dl }); fx('xf_magic_holy', x, tp.y - 6, 0.8, { delay: dl + 40 }); strike(world, a, x, tp.y, 26, dl + 80, opts({ base: base * 0.4, pop: 180 }));
      }
      fx('ex_level_up_pillar', tp.x, tp.y, 1.2, { delay: 1100 }); world.timers.push({ t: 1150, fn: () => { world.shake = 9; world.flash = { t: 0, dur: 400, col: '#ffd860' }; } });
      strike(world, a, tp.x, tp.y, 70, 1200, opts({ base: base * 1.1, launch: 300, pop: 240 }));
      return true;
    }
    case 'glacier': {   // a ring of ice round the foe that freezes, then shatters
      big('ABSOLUTE ZERO'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 40, dir: 2, t: -50, dur: 1400, pal: 0, team: a.team, glow: true, scale: 0.42 });
      for (let k = 0; k < 8; k++) {
        const an = k / 8 * Math.PI * 2, x = tp.x + Math.cos(an) * 56, y = tp.y + Math.sin(an) * 36, dl = 250 + k * 60;
        world.fx.push(fxAt(FX.ICE, x, y, 1.1, { delay: dl })); fx('xf_gv_spark', x, y - 6, 0.8, { delay: dl + 40 }); strike(world, a, x, y, 26, dl + 60, opts({ base: base * 0.35, pop: 140, status: true }));
      }
      world.timers.push({ t: 1100, fn: () => { world.shake = 10; world.flash = { t: 0, dur: 500, col: '#cff4ff' }; world.rings.push({ x: tp.x, y: tp.y, r: 80, t: 0, col }); } });
      world.fx.push(fxAt(FX.ICE, tp.x, tp.y, 2.2, { delay: 1100 })); fx('xf_ice_shatter', tp.x, tp.y - 8, 1, { delay: 1100 }); fx('xf_frost_nova', tp.x, tp.y, 1, { delay: 1150 }); strike(world, a, tp.x, tp.y, 80, 1200, opts({ base: base * 1.2, launch: 260, pop: 240, push: 80 }));
      return true;
    }
    case 'sage': {   // three shadow Sages round the foe, a bolt of night from each in turn, then one quiet ring of dark
      if (sp.hlv && typeof hollowSoulCast === 'function') return hollowSoulCast(world, a, sp, base, opts, tp);   // the Soul of Velmoth, a level card (hollowsoul.js)
      big('HOLLOW ECLIPSE');
      for (let k = 0; k < 3; k++) {
        const an = k / 3 * Math.PI * 2 - Math.PI / 2, dx = Math.cos(an) * 46, dy = Math.sin(an) * 28, dl = 150 + k * 220;
        show(dx, dy, 1100 - k * 120, k * 120, 0.9);
        world.fx.push(fxAt(FX.EXPLODE, tp.x, tp.y, 0.8, { delay: dl + 200, filter: elementFilter('dark') }));
        strike(world, a, tp.x, tp.y, 30, dl + 260, opts({ base: base * 0.45, pop: 160 }));
      }
      world.timers.push({ t: 1050, fn: () => { world.shake = Math.max(world.shake || 0, 5); world.rings.push({ x: tp.x, y: tp.y, r: 80, t: 0, col }, { x: tp.x, y: tp.y, r: 50, t: -80, col: '#ffffff' }); } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 1.6, { delay: 1050, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 80, 1150, opts({ base: base * 1.1, pop: 220, status: true }));
      world.timers.push({ t: 1200, fn: () => { if (!a.dead && a.mp != null && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + Math.round(a.maxMp * 0.15)); } });
      return true;
    }
    case 'lord': {   // the Demon Lord rises behind: six dark pillars, then a crushing ring that pulls them in
      big('ABYSSAL DOMINION'); world.summons.push({ sp: R.sp, x: a.x, y: a.y - 40, dir: 2, t: -50, dur: 1700, pal: 0, team: a.team, glow: true, scale: 0.55 });
      for (let k = 0; k < 6; k++) {
        const an = k / 6 * Math.PI * 2, x = tp.x + Math.cos(an) * 52, y = tp.y + Math.sin(an) * 32, dl = 300 + k * 110;
        world.fx.push(fxAt(FX.EXPLODE, x, y, 1.0, { delay: dl, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', x, y, 1, { delay: dl + 40 }); strike(world, a, x, y, 26, dl + 100, opts({ base: base * 0.4, pop: 200 }));
      }
      const pull = enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 120);
      world.timers.push({ t: 1150, fn: () => { world.shake = 12; world.flash = { t: 0, dur: 600, col: '#ff4a6a' }; world.rings.push({ x: tp.x, y: tp.y, r: 110, t: 0, col }, { x: tp.x, y: tp.y, r: 70, t: -80, col: '#ffffff' });
        for (const o of pull) if (!o.dead) { o.x += (tp.x - o.x) * 0.5; o.y += (tp.y - o.y) * 0.5; } } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 2.4, { delay: 1150, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 110, 1250, opts({ base: base * 1.4, launch: 300, pop: 280, status: true }));
      return true;
    }
  }
  return false;
}

;
// ==== js/hollowsoul.js ====
'use strict';
// THE SOUL OF VELMOTH (2026-11-26): a LEVEL card. The secret raid boss, Velmoth the Hollow Sage, sometimes leaves his
// soul behind as a card with NO RANK: it has a level instead (c.hl = { lv, k }), shown as "LV n" wherever a rank would be
// (defs.js rankStr / rankLabel). It levels up from kills made while it is in your deck or spell slots: 100 kills for
// level 2, 200 more for level 3, 300 more for level 4, 400 for level 5, then 500 a level from level 5 on (LIST2 decision 5,
// 2026-11-28: was up to 2,000 a level from level 20; LV 100 is now ~48,500 kills), and NO level cap: it levels forever
// (HSOUL.need). A card's saved level and kills are kept; it just needs fewer for its next levels. Inside, its level
// stands for a rank (level 1 = A, level 5 = SSS+, hsoulTier) so every system that reads c.tier still works; its spell
// hits harder again from level 6 (+12% a level to level 10, then +5% a level for ever, hsoulPow). It cannot be fused or fed (inventory.js). Its spell, Hollow Eclipse, is the showpiece:
// effects from PVFX Foundry by nerijs (CC0, tools/build_hollow_fx.py -> assets/hollow_fx.png), more of them each level.
// drop: the Fallen Goddess is extremely rare (1% of the day's full haul, 0.3% of the rest) and only ever once per player
const HSOUL = { sp: 'rz056h', max: Infinity, need: L => 100 * Math.min(L, 5), drop: 0.01, dropAgain: 0.003, col: '#c9a8ff', boost: 0.12 };
const hsoulTier = L => Math.min(9, 4 + L);
// every kill it takes to reach level L from level 1 (G6: the capped curve, for selling and any totals)
const hsoulTotal = L => { let t = 0; for (let i = 1; i < (L || 1); i++) t += HSOUL.need(i); return t; };
SPECIES[HSOUL.sp] = { name: 'Fallen Goddess', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'evade', trait: 'Hollow Soul',
  spell: { ...SPECIES.rz056.spell, n: 'Hollow Eclipse', d: 'The goddess answers: a sigil opens under your foe, three shadow Sages strike, and the dark folds in. Every level wakes more of it', short: 'Hollow Eclipse: grows grander with every level the card gains.' } };
if (D.monsters && D.monsters.rz056) D.monsters[HSOUL.sp] = D.monsters.rz056;   // (his own art on the card)
// THE NAMES (2026-11-26, the user: "rename the cards"): the dark form is the Fallen Goddess, the holy form the Holy Goddess
// (the portrait shows the goddess fallen or in her light, hsGoddess); her spell is still Hollow Eclipse
// (a level card's kind: c.hl.theme, none for the Fallen Goddess; other kinds add their name, species, palette, ladder and powers
// to these tables: the Thank You card, thankyou.js)
const hsTheme = c => (c && c.hl && c.hl.theme) || 'dark';
const HS_NAMES = { dark: 'Fallen Goddess', holy: 'Holy Goddess' }, HS_SPECIES = {}, HS_SHORT = {}, HS_FOOT = {};
const hsName = c => HS_NAMES[hsTheme(c)] || HS_NAMES.dark;
{ const base = cardName; cardName = c => c && c.hl ? hsName(c) : base(c); }
// a box in the frames' own pixel border, from the outside in: black, light gold, gold, dark gold, a dark line, then the fill
// (ap: screen or layer pixels per art pixel), so anything laid on the card matches the picture's own windows
// the back's panel edge, per card (2026-11-26, to match the frames: silver on the Star, silver and crimson on the Moonwatch,
// gold and red on the Thank You card; the goddesses keep gold). Five rings, outside in, then the fill.
const HS_PANEL = {
  star: { edge: ['#05081a', '#f0f8ff', '#c4d6ec', '#7d8fae', '#0a1024'], fill: '#0e1430' },
  moon: { edge: ['#0a0204', '#eceef4', '#b8bcc8', '#8a2234', '#1a0408'], fill: '#110c1c' },
  thanks: { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' } };
function hsGoldBox(g, x, y, w, h, ap, fill, edge) {
  (edge || ['#0a0100', '#f5dc7a', '#e6c64a', '#9d8546', '#1e0500']).forEach((col, i) => { g.fillStyle = col; g.fillRect(x + i * ap, y + i * ap, w - 2 * i * ap, h - 2 * i * ap); });
  g.fillStyle = fill; g.fillRect(x + 5 * ap, y + 5 * ap, w - 10 * ap, h - 10 * ap);
}
function makeHollowCard(theme) { const c = { uid: uid(), sp: HS_SPECIES[theme] || HSOUL.sp, tier: hsoulTier(1), hl: { lv: 1, k: 0 } }; if (theme && theme !== 'dark') c.hl.theme = theme; return c; }
// EACH LEVEL CARD IS UNIQUE (the user): one Fallen Goddess and one Holy Goddess at most, counting cards and Storage
const hsOwned = (pr, theme) => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].some(c => c && c.hl && hsTheme(c) === (theme || 'dark'));
// THE HOLY GODDESS comes only by mail, one real calendar month after the save first met this (pr.hsStart: older saves had no
// start date, so their month starts the first time they load with this): a letter carrying her card, sent once
const HS_HOLY_MAIL = { key: 'holyGoddess', title: 'A light from the stair', text: 'A month has passed since you set out, hunter. Something came down the golden stair for you: the Holy Goddess, a card with no rank. She grows with every kill, for ever. There is only one of her.' };
function hsHolyDue(pr) { pr.hsStart = pr.hsStart || Date.now(); const d = new Date(pr.hsStart); d.setMonth(d.getMonth() + 1); return Date.now() >= d.getTime(); }
function hsHolyTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function') return;
  if ((pr.mailKeys || {})[HS_HOLY_MAIL.key] || hsOwned(pr, 'holy') || !hsHolyDue(pr)) return;
  sendMail(game, { ...HS_HOLY_MAIL, gifts: { cards: [{ hl: 'holy' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hsHolyTick(game); return r; }; }
// the card's info page line (inventory.js)
function hsoulInfo(c) {
  const H = c.hl, L = H.lv || 1;
  return `A LEVEL card: it has no rank and no limit. It grows from kills made while it is in your deck or spell slots, for ever: an elite counts 3, a Guardian, boss or Alpha 10, a raid boss 50, each minute of play adds 1 (up to 60 a day), and a maxed Layer's XP feeds it (10 XP = 1 kill) (level ${L}, ${H.k || 0} / ${HSOUL.need(L)} kills to level ${L + 1}; spell power x${hsoulPow(L).toFixed(2)}). It cannot be fused or fed.`;
}
// its spell: the level rides along (sp.hlv), and past level 5 the power keeps climbing
const hsoulPow = L => 1 + HSOUL.boost * Math.max(0, Math.min(L, 10) - 5) + 0.05 * Math.max(0, L - 10);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl) { const L = c.hl.lv || 1; s.hlv = L; s.power = Math.round(s.power * hsoulPow(L)); if (c.hl.theme === 'holy') { s.hholy = true; s.el = 'holy'; s.name = 'Radiant Eclipse'; } } return s; }; }   // (the Holy Goddess: holy, Radiant Eclipse)

// ---- levelling by kills (2026-11-26, the user agreed: kills stay the main way, stronger foes count for more, and active play
// time adds a little, capped each day, so a quiet night of farming or fishing still nudges it and leaving the game open does not)
//   an elite counts 3 kills, a Guardian, boss, mini boss or Alpha 10, a raid boss 50 (HS_GAIN)
//   play time: 1 kill's worth per minute you are really playing (a key, click, touch or a step in the last minute), at most 60 a day
const HS_GAIN = { elite: 3, boss: 10, raid: 50, minute: 60000, idle: 60000, cap: 60 };
const hsKillWorth = m => m.raid ? HS_GAIN.raid : (m.boss || m.guardian != null || m.miniBoss || m.eliteEvt) ? HS_GAIN.boss : m.elite ? HS_GAIN.elite : 1;
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => { const r = ok(game, w, m); if (m && !m.ally) hsoulGain(game, w, hsKillWorth(m)); return r; }; }
function hsoulGain(game, w, n) {
  const pr = game.profile; if (!pr || !pr.cards || !(n > 0)) return;
  const live = new Set([...(pr.deck || []), ...(pr.spells || []).filter(Boolean)]);
  for (const c of pr.cards) {
    if (!c.hl || !live.has(c.uid)) continue;
    const H = c.hl; H.lv = H.lv || 1; if (H.lv >= HSOUL.max) continue;
    H.k = (H.k || 0) + n;
    while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, w, c); }
  }
}
const hsoulKill = (game, w) => hsoulGain(game, w, 1);
const HS_ACT = { at: 0, x: 0, y: 0 };
function hsoulTime(game, dt) {
  const pr = game.profile, w = game.world, p = w && w.player; if (!pr || game.scene !== 'world' || !p) return;
  const now = performance.now();
  if (keys.size || mouse.down || Math.abs(p.x - HS_ACT.x) + Math.abs(p.y - HS_ACT.y) > 2) HS_ACT.at = now;
  HS_ACT.x = p.x; HS_ACT.y = p.y;
  if (now - HS_ACT.at > HS_GAIN.idle) return;
  const T = pr.hsTime && pr.hsTime.day === dayNo() ? pr.hsTime : (pr.hsTime = { day: dayNo(), ms: 0, n: 0 });
  if (T.n >= HS_GAIN.cap) return;
  T.ms += dt;
  if (T.ms >= HS_GAIN.minute) { T.ms -= HS_GAIN.minute; T.n++; hsoulGain(game, w, 1); }
}
{ const ok = playTick; playTick = (game, dt) => { ok(game, dt); hsoulTime(game, dt); }; }
function hsoulLevelUp(game, w, c) {
  const p = w && w.player, L = c.hl.lv;
  if (game.refreshPlayer) game.refreshPlayer();
  game.toast(L === 10 ? `${cardName(c).toUpperCase()} reaches LEVEL ${L}: Hollow Eclipse is whole, and it keeps on growing` : `${cardName(c).toUpperCase()} rises to LEVEL ${L}! (${HSOUL.need(L)} kills to the next)`, HSOUL.col);
  if (p) { hsoulRise(w, p, L); floatText(w, p.x, p.y - 56, `SOUL LEVEL ${L}`, HSOUL.col, 12); }
  game.save();
}
// the level-up (and the drop): a summoning circle opens under you, the halo settles over your head, a burst of light
function hsoulRise(w, p, L) {
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) w.fx.push(f); };
  fx('hv_portal', p.x, p.y + 4, 1, 0); fx('hv_circle', p.x, p.y + 4, 0.9, 150);
  fx('hv_nova', p.x, p.y - 14, 0.9, 700); fx('hv_crown', p.x, p.y - 40, 0.9, 800);
  w.rings.push({ x: p.x, y: p.y, r: 40, t: -700, col: HSOUL.col }, { x: p.x, y: p.y, r: 24, t: -780, col: '#ffffff' });
  w.shake = Math.max(w.shake || 0, 3);
}

// ---- the drop: now and then, the Hollow Sage leaves his soul behind (a tenth of full clears, 4% of the rest)
{ const ok = raidReward; raidReward = (game, w, R) => {
  const s = raidState(game.profile)[R.id], full = !s || s.day !== dayNo(); ok(game, w, R);
  if (R.id !== 'sage' || hsOwned(game.profile, 'dark') || Math.random() >= (full ? HSOUL.drop : HSOUL.dropAgain)) return;
  game.pickup({ kind: 'card', item: makeHollowCard(), force: true });
  game.toast('Something stays behind where Velmoth fell: the FALLEN GODDESS, a card with no rank. It grows with every kill.', HSOUL.col);
  if (w.player) hsoulRise(w, w.player, 1); game.save();
}; }

// ---- Hollow Eclipse (raids.js raidSkill hands the Soul's cast here): the more levels, the more of it wakes
//  1+ a hex sigil under the foe, three shadow Sages and a burst of night from each, then the void implodes
//  3+ a gravity well drags the foes together first     5+ three void rifts tear open round them
//  7+ a ring of shadow spikes                          8+ shadow tendrils seize every foe close by
//  10 time stops: a clock face shatters before it all begins
function hollowSoulCast(world, a, sp, base, opts, tp) {
  const HL = !!sp.hholy, K = n => (HL && n !== 'time' ? 'hh_' : 'hv_') + n;   // (the Holy Goddess casts the same steps in light: hh_ effects, no shadow Sages)
  const L = sp.hlv || 1, col = sp.hholy ? '#ffe28a' : HSOUL.col, pre = L >= 10 ? 650 : 0;
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  world.spellName = { str: `${HL ? 'RADIANT' : 'HOLLOW'} ECLIPSE · LV ${L}`, col: HL ? '#ffe28a' : col, t: 2000, team: a.team, big: true };
  if (L >= 10) { fx(K('time'), tp.x, tp.y - 20, 1.1, 0); world.timers.push({ t: 520, fn: () => { world.flash = { t: 0, dur: 260, col: '#e8dcff' }; } }); }
  fx(K('circle'), a.x, a.y + 4, 0.8, pre); fx(K('sigil'), tp.x, tp.y, 1 + L * 0.04, pre + 80);
  if (L >= 3) {
    fx(K('well'), tp.x, tp.y, 1 + L * 0.05, pre + 200);
    const pull = enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 110 + L * 6);
    world.timers.push({ t: pre + 600, fn: () => { for (const o of pull) if (!o.dead && !o.heavy) { o.x += (tp.x - o.x) * 0.45; o.y += (tp.y - o.y) * 0.45; } } });
  }
  for (let k = 0; k < 3; k++) {   // the three shadow Sages, each with its burst of night
    const an = k / 3 * Math.PI * 2 - Math.PI / 2, dx = Math.cos(an) * 50, dy = Math.sin(an) * 30, dl = pre + 250 + k * 200;
    if (!HL) world.summons.push({ sp: 'rz056', x: tp.x + dx, y: tp.y + dy, dir: dirTo(-dx || 1, -dy || 0), t: -dl + 100, dur: 1100 - k * 100, pal: 0, team: a.team, glow: true, scale: 1.1 });
    fx(K('burst'), tp.x + dx * 0.3, tp.y + dy * 0.3, 0.9 + L * 0.03, dl + 180);
    strike(world, a, tp.x, tp.y, 34, dl + 240, opts({ base: base * 0.4, pop: 150 }));
  }
  if (L >= 5) for (let k = 0; k < 3; k++) {
    const an = k / 3 * Math.PI * 2 + 0.5, x = tp.x + Math.cos(an) * 62, y = tp.y + Math.sin(an) * 36, dl = pre + 450 + k * 120;
    fx(K('rift'), x, y, 0.9, dl); strike(world, a, x, y, 26, dl + 200, opts({ base: base * 0.3, pop: 120 }));
  }
  if (L >= 7) for (let k = 0; k < 6; k++) {
    const an = k / 6 * Math.PI * 2, x = tp.x + Math.cos(an) * 46, y = tp.y + Math.sin(an) * 28;
    fx(K('spikes'), x, y + 6, 0.8, pre + 900 + k * 40);
  }
  if (L >= 7) strike(world, a, tp.x, tp.y, 70, pre + 1000, opts({ base: base * 0.5, launch: 220, pop: 180 }));
  if (L >= 8) for (const o of enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 140).slice(0, 6)) {
    fx(K('tendrils'), o.x, o.y + 4, 0.9, pre + 820); strike(world, a, o.x, o.y, 20, pre + 1000, opts({ base: base * 0.3, status: true }));
  }
  const fin = pre + 1150;   // the finale: the void folds in on the foe
  fx(K('implode'), tp.x, tp.y - 6, 0.85 + L * 0.05, fin);
  world.timers.push({ t: fin + 120, fn: () => { world.shake = Math.max(world.shake || 0, 3 + Math.min(4, L * 0.4)); world.rings.push({ x: tp.x, y: tp.y, r: 70 + L * 6, t: 0, col }, { x: tp.x, y: tp.y, r: 44 + L * 3, t: -80, col: '#ffffff' }); } });
  strike(world, a, tp.x, tp.y, 70 + L * 5, fin + 200, opts({ base: base * (1 + L * 0.08), pop: 220, status: true }));
  world.timers.push({ t: fin + 300, fn: () => { if (!a.dead && a.maxMp) a.mp = Math.min(a.maxMp, (a.mp || 0) + Math.round(a.maxMp * (0.1 + L * 0.01))); } });
  return true;
}

// ---- THE LEVEL CARD'S OWN LOOK (2026-11-26, the user: "a different layout/look, same frame/card, a colour scheme that
// gives the feel it can infinitely level up"). Its own frame at every level (Gemini's ouroboros card, below), and inside: a tunnel of rings falling away to a bright vanishing point behind
// Velmoth, an infinity mark in place of the element gem, LEVEL n on the rank strip, and a new effect box: the kill bar to
// the next level and the ladder of what each level woke, running off into the infinity mark. Still images, like every card.
const HS_LOOK = { void: '#0e0820', deep: '#26104c', mid: '#6a3cc8', glow: '#b48cff', cyan: '#7fe8ff', pink: '#ff9ae6', gold: '#ffd860', hue: 265 };
// the HOLY colours (Gemini's gold-and-pearl card with wings and clouds, 2026-11-26): a level card with c.hl.theme 'holy'
const HS_HOLY = { void: '#5a4418', deep: '#b8903c', mid: '#e0b850', glow: '#fff0b0', cyan: '#bfe6ff', pink: '#ffe0f4', gold: '#ffd860', hue: 45 };
const HS_PALS = {};
const hsPal = c => HS_PALS[hsTheme(c)] || (hsTheme(c) === 'holy' ? HS_HOLY : HS_LOOK);
const HS_LADDER = [[1, 'Sigil and Sages'], [3, 'Gravity well'], [5, 'Void rifts'], [7, 'Shadow spikes'], [8, 'Shadow tendrils'], [10, 'Time stops']];
const HS_LADDERS = {};
const hsLadder = c => HS_LADDERS[hsTheme(c)] || HS_LADDER;
// the infinity mark: a lemniscate, drawn (fonts differ on the glyph)
function hsInfinity(x, y, r, lw, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, d = 1 + Math.sin(a) ** 2, px = x + r * Math.cos(a) / d, py = y + r * Math.sin(a) * Math.cos(a) / d * 1.25; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.stroke(); ctx.restore();
}
// THE ORB'S INFINITY (2026-11-26, the user: "the infinity symbol doesn't match the card's look, isn't blending well and some
// aren't centred"). Drawn as pixel art at the frame's own pixel size (F.grid frame units per art pixel), about 60% of the orb's
// inner width, centred on the orb as measured from the art, in the card's own inks (HS_INK, like its name): a light top row,
// the main tone, a darker bottom row, and a one-pixel outline in the card's dark.
const HS_INF = ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'];
// (2026-11-26, the user: "the infinity symbol and level aren't smoothly aligned or sized"): every block snaps to whole screen
// pixels, centred on the orb's own pixel; an orb too small for the 9x5 shape (a tiny card) gets a 5x3 one. hsInfGeom gives the
// shape, its block size and where it sits, so the small card's level can sit on the same line at the same height.
const HS_INF_S = ['.#.#.', '#.#.#', '.#.#.'];
// (2026-12-05, the user: "the infinity symbols aren't centred and aren't fitting in the circle frame in some of them", then BUILD IT)
// Each frame's round opening, measured from its own art (a circle fitted to the ring's inner edge on 96 rays): its centre and
// inner radius in the frame's units. F.orb was set by hand and was up to 1.5 art pixels off, with radii from 0.8 to 1.25 of the
// real opening, so the same rule gave a different look on every card. The Heart's frame shares the Star's opening.
const HS_HOLE = {
  'assets/card_frame_pixel.png': [110.2, 13.1, 7.7], 'assets/mini_frame_pixel.png': [13.1, 11.6, 7.5],
  'assets/card_frame_holy_pixel.png': [742.7, 82.4, 52.2], 'assets/mini_frame_holy_pixel.png': [93.6, 84.2, 56.4],
  'assets/card_frame_thanks_pixel.png': [745.6, 88.2, 53.2], 'assets/mini_frame_thanks_pixel.png': [94.9, 84.8, 56.8],
  'assets/card_frame_star_pixel.png': [746.3, 85.5, 46.2, 1], 'assets/mini_frame_star_pixel.png': [87.4, 86.3, 46.5, 1],
  'assets/card_frame_heart_pixel.png': [746.6, 85.4, 46.2, 1], 'assets/mini_frame_heart_pixel.png': [87.4, 86.4, 46.4, 1],
  'assets/card_frame_moon_pixel.png': [753.3, 83.8, 55.2, 1], 'assets/mini_frame_moon_pixel.png': [87, 85.9, 56.5, 1],
  'assets/card_frame_portrait_pixel.png': [717.5, 83.5, 24.4], 'assets/mini_frame_portrait_pixel.png': [86.6, 85.9, 25.4],
  'assets/card_frame_armoury_pixel.png': [524.8, 52.4, 37.3], 'assets/mini_frame_armoury_pixel.png': [63.5, 58.2, 40.4],
  'assets/card_frame_chain_pixel.png': [525.6, 56, 41.2, 1], 'assets/mini_frame_chain_pixel.png': [64.5, 58.2, 41.4, 1] };
// ONE RULE for every card: the ∞ is HS_INF_W of the opening's width (with its outline where that shows), its blocks are whole
// DEVICE pixels (the canvas runs at the screen's own resolution, so a block is no longer 3 screen pixels at a time) and it is
// centred on the opening's exact middle. A frame not in HS_HOLE falls back to F.orb.
const HS_INF_W = 0.6;
// The outline counts in the ∞'s width only where it can be seen (HS_HOLE's 4th value, 1): on the gold, purple and Armoury cards
// the dark outline melts into the dark opening, while the Moon's and Chain's dark red on navy and the Star's and Heart's dark
// outline on pale glass stand out, so there the rule measures the ∞ with its outline (checked side by side, 2026-12-05).
function hsInfGeom(F, x, y, k) {
  // (while a card turns over, the canvas is squeezed sideways: then the ∞ is drawn in the canvas's own units, unsnapped)
  const [ox, oy, orr] = HS_HOLE[F.src] || F.orb, T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0;
  const T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a;
  const cxD = (x + ox * k) * s + T.e, cyD = (y + oy * k) * s + T.f, dD = 2 * orr * k * s;
  // (the block size nearest the rule, of the two whole sizes around it, as long as the ∞ with its outline stays inside the ring)
  const u = (HS_HOLE[F.src] || [])[3] ? 11 : 9, t = dD * HS_INF_W / u;
  let pat = HS_INF, P = dev ? [Math.floor(t), Math.ceil(t)].filter(p => p >= 1 && 11 * p <= dD * 0.95).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0] || 1 : t;
  if (11 * P > dD * 0.95) pat = HS_INF_S;
  const cw = pat[0].length, ch = pat.length, rd = v => dev ? Math.round(v) : v, x0D = rd(cxD - cw * P / 2), y0D = rd(cyD - ch * P / 2);
  // (device pixels for the drawing; cy and h in the canvas's own units, for the small card's level that sits on the ∞'s line)
  return { pat, P, cw, ch, x0D, y0D, dev, cx: (x0D + cw * P / 2 - T.e) / s, cy: (y0D + ch * P / 2 - T.f) / s, h: ch * P / s };
}
function hsOrbInf(F, x, y, k, c) {
  const G = hsInfGeom(F, x, y, k), { pat, P, cw, ch, x0D: x0, y0D: y0 } = G, ink = hsInk(c), on = (i, j) => j >= 0 && j < ch && pat[j][i] === '#';
  ctx.save(); if (G.dev) ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = ink.line;
  for (let j = -1; j <= ch; j++) for (let i = -1; i <= cw; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) ctx.fillRect(x0 + i * P, y0 + j * P, P, P);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (on(i, j)) { ctx.fillStyle = !on(i, j - 1) && j < ch / 2 - 0.5 ? ink.top : !on(i, j + 1) && j > ch / 2 ? shade(ink.mid, -0.22) : ink.mid; ctx.fillRect(x0 + i * P, y0 + j * P, P, P); }
  ctx.restore(); return G;
}
// a seeded random, so the stars never move between draws
const hsRng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// the endless tunnel behind the portrait: rings shrinking toward a white-hot vanishing point, the hue walking violet,
// blue and pink, and a scatter of stars
function hsTunnel(ax, ay, aw, ah, round, P = HS_LOOK, g2 = ctx) {
  const cx = ax + aw / 2, cy = ay + ah * 0.4, R = Math.hypot(aw, ah) * 0.6;
  const g = g2.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.05, P.cyan); g.addColorStop(0.16, P.glow); g.addColorStop(0.42, P.deep); g.addColorStop(1, P.void);
  g2.fillStyle = g; g2.fillRect(ax, ay, aw, ah);
  for (let i = 9; i >= 0; i--) {
    const s = Math.pow(0.74, i), rw = aw * 1.15 * s, rh = ah * 1.1 * s, hue = P.hue + Math.sin(i * 0.9) * (P.hue > 200 ? 40 : 14) + i * (P.hue > 200 ? 6 : 2);
    g2.strokeStyle = `hsla(${hue},90%,${62 + i * 3}%,${0.18 + (9 - i) * 0.05})`; g2.lineWidth = Math.max(0.5, 2.2 * s + 0.4);
    rrect(g2, cx - rw / 2, cy - rh / 2, rw, rh, Math.max(1, (round || 10) * s)); g2.stroke();
  }
  const r = hsRng(56), st = Math.max(0.6, aw / 90);
  for (let i = 0; i < 26; i++) { const sx = ax + r() * aw, sy = ay + r() * ah, b = r(), z = st * (b > 0.85 ? 1.6 : 1); g2.fillStyle = b > 0.8 ? '#ffffff' : b > 0.5 ? P.cyan : P.pink; g2.globalAlpha = 0.35 + b * 0.5; g2.fillRect(sx, sy, z, z); }
  g2.globalAlpha = 1;
}
// (grid: frame units per art pixel, for the pixel layer below; orb: the gem's dark middle, measured off the art, 2026-11-26)
// the frames. DARK: Gemini's PIXEL-ART ouroboros cards (2026-11-26, the painted ones "looked way too AI"), kept as drawn
// by tools/cut_pixel_frames.py; their windows are measured in the art's grid pixels (124 x 188 big, 118 x 158 small). HOLY:
// its pixel-art pair, measured in the pictures' own pixels (below).
// ladder: where the level list goes (cols to a row; the "for ever" line under it); blurb: the short line and the passive.
const HSF_PIX = { src: 'assets/card_frame_pixel.png', W: 124, H: 188, grid: 1, pixel: true, name: [5.6, 5.2, 99.2, 20.5], orb: [110.2, 13, 7.7], plaque: [84, 27, 119, 39],
  port: [40.5, 65.5, 26], spell: [5, 106, 119, 116], track: [7, 120, 118, 125], blurb: [6, 128, 119, 142], ladder: [6, 143, 80, 185], cols: 1,
  pow: [83, 146, 99, 164], mp: [102, 146, 118, 164], cd: [83, 167, 118, 183], ink: '#f4ecff', soft: '#c8b8e8' };
// HOLY: Gemini's pixel-art holy cards (a gold rune ring, clouds, the stair up to the gates; kept as drawn, cut by
// tools/cut_pixel_frames.py), measured in their pictures' own pixels. runes: the ring's glyphs (tools/holy_runes.py)
const HSF_HOLY = { src: 'assets/card_frame_holy_pixel.png', W: 835, H: 1263, grid: 6.577, pixel: true, runes: 'card_frame_holy_pixel', name: [38, 36, 668, 134], orb: [742.2, 82.5, 51.2],
  plaque: [565, 175, 800, 260], port: [290, 427, 164], spell: [25, 708, 817, 767], track: [40, 805, 795, 828], blurb: [40, 845, 820, 950], ladder: [40, 955, 520, 1240], cols: 1,
  pow: [558, 983, 675, 1092], mp: [688, 983, 805, 1092], cd: [558, 1108, 805, 1225], ink: '#f4ecff', soft: '#d8d0f0' };
// small cards: name (a rect), bar (where the kill bar goes: a rect, or the third cell), cells (power, MP, then the
// passive or the bar, then the cooldown)
const HSM_PIX = { src: 'assets/mini_frame_pixel.png', W: 118, H: 158, grid: 1, pixel: true, orb: [13.2, 11.5, 7.5], tag: [90, 4, 113, 17], port: [58, 50.5, 24, 24],
  name: [26, 4, 83, 18], bar: [6, 88, 112, 95], cells: [[5, 101, 56, 125], [62, 101, 112, 125], [5, 129, 56, 152], [62, 129, 112, 152]], badge: [93, 75] };
const HSM_HOLY = { src: 'assets/mini_frame_holy_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [93.8, 84.3, 55.4], tag: [667, 25, 850, 142], port: [439, 380, 179, 179],
  name: [20, 655, 858, 708], cells: [[30, 745, 430, 933], [450, 745, 853, 933], [30, 955, 430, 1150], [450, 955, 853, 1150]], badge: [700, 560] };
// each kind's own frames (a kind with none uses the holy pair if gold, else the dark pair): the Thank You card's are in thankyou.js
const HS_FRAMES = {};
const hsFrameBig = c => (HS_FRAMES[hsTheme(c)] || {}).big || (hsPal(c) === HS_HOLY ? HSF_HOLY : HSF_PIX);
const hsFrameMini = c => (HS_FRAMES[hsTheme(c)] || {}).mini || (hsPal(c) === HS_HOLY ? HSM_HOLY : HSM_PIX);
// THE GODDESS IN THE PORTRAIT (2026-11-26, the user: "I want the hero in the centre to be an evil goddess form and a holy"):
// the dark card shows the goddess fallen (Seraphine's sprite, goddess.js, recoloured: her white robe and wings into
// violet-black, her gold into crimson, her skin pale and cold), the holy card the goddess in her own white and gold
// (goddessBank 8, Hikari, who keeps Seraphine's colours).
let HS_EVIL = null;
function hsEvilBank() {
  if (HS_EVIL) return HS_EVIL;
  const B = D.npcs[GODDESS_ART]; if (!B) return null;
  const im = img(B.imgs ? B.imgs[0] : B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const [h, s2, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); let H, S, Lt;
    if ((h < 38 || h > 330) && l > 0.55 && s2 > 0.15) { H = 260; S = 0.12; Lt = l * 0.92; }   // (skin, pinkish to peach: pale, a little cold)
    else if (h >= 24 && h < 70 && s2 > 0.3) { H = 345; S = 0.7; Lt = 0.08 + l * 0.32; }   // (gold hair and trim: a deep dark wine, so her pale face shows)
    else if (l > 0.62 || s2 <= 0.3 || (h >= 170 && h < 300)) { H = 272; S = 0.5; Lt = 0.12 + l * 0.38; }   // (the pale lavender robe, wings and hat: violet-black, light enough to stand off the dark window)
    else { H = 345; S = Math.min(1, s2 * 1.1); Lt = l * 0.55; }   // (any other colour, her lips and cheeks: a darker crimson)
    const [r, gg, b] = hsl2rgb(H, S, Lt); px[i] = r; px[i + 1] = gg; px[i + 2] = b;
  }
  g.putImageData(d, 0, 0);
  return (HS_EVIL = { canvas: c, frames: B.frames, anims: B.anims });
}
// the goddess standing in the portrait window (centred, about two thirds of its height); false if her picture is not ready
function hsGoddess(holy, cx, cy, rx, ry, now) {
  const B = holy ? (typeof goddessBank === 'function' && goddessBank(8)) : hsEvilBank(); if (!B) return false;
  const seq = (B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length))) || [], e = seqFrame(seq, now, true); if (!e) return false;
  const r = B.frames[e[0]]; if (!r) return false;
  const sc = ry * 1.45 / r[3], sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(cx - r[2] * sc / 2), Math.round(cy - r[3] * sc / 2 + ry * 0.04), r[2] * sc, r[3] * sc);
  ctx.imageSmoothingEnabled = sm; return true;
}
// the portrait: the pixel card keeps Gemini's plain night (its dark blue, a few square stars); the holy one has the tunnel
function hsPortrait(F, P, cx, cy, rx, ry, k, now, c) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (F.pixel) {   // the pixel card keeps Gemini's plain night in the window: its own dark blue and a few square stars
    ctx.fillStyle = '#18173a'; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    const r = hsRng(77); for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = 0.45 + r() * 0.5, b = r(); ctx.fillStyle = b > 0.6 ? '#7fe8ff' : b > 0.3 ? '#ff7ad8' : '#ffffff'; ctx.fillRect(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d * 0.9), Math.max(1, k), Math.max(1, k)); }
  } else hsTunnel(cx - rx, cy - ry, rx * 2, ry * 2, rx, P);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 0.45, ry * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  if (HS_SPECIES[hsTheme(c)] || !hsGoddess(P === HS_HOLY, cx, cy, rx, ry, now)) monsterPreview(c.sp, cx - rx * 0.82, cy - ry * 0.8, rx * 1.64, ry * 1.5, 9, now, 'idle', 3);   // (Velmoth, until her picture loads)
  ctx.restore();
}
function hsFrameImg(F, im, x, y, w, h, glow, sel) {
  // (the pixel card is Gemini's full picture: drawn smooth so its pixels shrink evenly, and with no glow round it)
  ctx.save(); if (!F.pixel || sel) { ctx.shadowColor = sel ? 'rgba(255,255,255,0.9)' : glow; ctx.shadowBlur = (sel ? 8 : 6) * RES; }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, x, y, w, h); ctx.restore();
}
// THE RUNES GLOW one at a time, going slowly round the ring (the user), and only on the big card, when it is being looked at;
// the small cards stay still like every card. Each glyph is lifted from its own picture (assets/<card>_runes.png) and laid
// over itself with added light and a soft halo, fading in and out over HS_RUNE.ms.
const HS_RUNE = { ms: 1700, glow: '#fff3b0' };
function hsRunes(F, x, y, k, u) {
  const R = window.HOLY_RUNES && HOLY_RUNES[F.runes], im = R && img(`assets/${F.runes}_runes.png`); if (!R || !im || !im.complete || !im.naturalWidth) return;
  hsRingWave(R, im, x, y, k, u, HS_WAVE.kinds[(F.runes.match(/star|moon|thanks|holy/) || ['holy'])[0]]);
}
// THE FLOWING WAVE (2026-11-26, the user on the star and moon rings: "doesn't seem smooth, just looks like a ball of light going
// around", then "do that to the other level cards"). No round halo: only the pieces themselves light (a rune, a star, the
// constellation lines, a moon), with a faint glow hugging their shape. A crest of light moves round the ring, about three pieces
// lit at once (the one ahead brightening, the one behind dimming), easing in and out, one piece every K.ms.
// over: pale pieces on a pale band (the star's silver, the Thank You card's gold) are drawn over it with their glow, plus a
// little added light; the others (the holy card's navy band, the moons) are added as light.
const HS_WAVE = { span: 1.5, kinds: {
  holy: { ms: 1900, peak: 0.85, glow: '#fff3b0', blur: 5, over: false },
  thanks: { ms: 1900, peak: 0.9, glow: '#fff8e0', blur: 7, over: true },
  star: { ms: 2400, peak: 0.85, glow: '#bfe8ff', blur: 7, over: true },
  moon: { ms: 2400, peak: 0.8, glow: '#bfe8ff', blur: 4, over: false } } };
function hsRingWave(R, im, x, y, k, u, K) {
  const n = R.glyphs.length, pos = performance.now() / K.ms % n;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.shadowColor = K.glow; ctx.shadowBlur = K.blur * u * RES;
  R.glyphs.forEach((g, j) => {
    let d = j - pos; d -= Math.round(d / n) * n;
    if (Math.abs(d) >= HS_WAVE.span) return;
    const c = Math.cos(Math.PI / 2 * d / HS_WAVE.span), a = K.peak * c * c, [bx0, by0, bx1, by1] = g.box, dx = x + bx0 * k, dy = y + by0 * k, dw = (bx1 - bx0) * k, dh = (by1 - by0) * k;
    ctx.globalCompositeOperation = K.over ? 'source-over' : 'lighter'; ctx.globalAlpha = a; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh);
    if (K.over) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.35; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh); }
  });
  ctx.restore();
}
// ---- THE PIXEL LAYER (2026-11-26, the user: "the details and layout of them and the gauge look bad; the gauge should match
// the card's aesthetic"). Every word, the gauge and the stat icons are drawn on a small canvas at the art's own pixel size
// (F.grid: frame units per art pixel; ls: layer pixels per art pixel), blown up over the card with hard edges; the words go
// on top in the game's own lettering (hsReplay). Two inks only (cream and gold). Kept per card state, so it is drawn once, not every frame.
const HSX = { cream: '#f4ead2', gold: '#ffd24a', dim: '#5a5478', shade: '#0a0816',
  dark: { hi: '#e0ccff', mid: '#9a6cf0', lo: '#5a34b0' }, holy: { hi: '#fff4a8', mid: '#ffcc33', lo: '#b8800c' }, empty: { top: '#2a2650', mid: '#15132e' } };
// tiny pixel icons, one character per art pixel (. clear, # main, + light, - dark)
const HS_ICON = {
  sword: ['.....+#', '....+#.', '.-.+#..', '..##...', '..-#...', '.#..-..', '#......'],
  drop:  ['..+..', '..#..', '.+##.', '.###.', '#+###', '####-', '.###.'],
  glass: ['#####', '.+#-.', '..#..', '..+..', '.-#+.', '.###.', '#####'],
  inf:   ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'],
  dia:   ['..#..', '.#+#.', '#+##-', '.#-#.', '..#..'] };
const HS_ICON_COL = { sword: ['#f0e6c8', '#ffffff', '#8a8070'], drop: ['#5ab8ff', '#cfeeff', '#2a6ab0'], glass: ['#ffd24a', '#fff4a8', '#b8800c'], inf: ['#7fe8ff', '#ffffff', '#2a8aa8'] };
function hsIcon(g, name, x, y, ls, cols) {
  const [m, l, d] = cols || HS_ICON_COL[name]; HS_ICON[name].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return; g.fillStyle = ch === '+' ? l : ch === '-' ? d : m; g.fillRect(Math.round(x + i * ls), Math.round(y + j * ls), ls, ls); }));
}
// WORDS (2026-11-26, the user: the pixel font "doesn't look like the other in-game cards"): the layer no longer draws
// letters. hsPxText records each word (where it goes, in layer pixels, its ink, alignment and room), the layer keeps the
// list, and hsReplay draws them on the card in the game's own lettering after the layer is laid down: the name in the
// card-title metal like every card (NAME_METAL 8, white into gold), the rest in the game's text, at the size the pixel
// letters had (never under 7). HS_SC: screen pixels per layer pixel for the layer being built.
let HS_SC = 1;
const hsSize = gs => Math.max(7, 7 * gs * HS_SC * 1.2);
const hsTW = (g, str, gs) => ctw(str, hsSize(gs)) / HS_SC;
function hsPxText(g, str, x, y, gs, col, align = 'left', maxW = 0) {
  const size = maxW ? fitSize(str, maxW * HS_SC, hsSize(gs), 5) : hsSize(gs);
  (g.hsTexts = g.hsTexts || []).push({ str, x, y, col, size, align, maxW: maxW * HS_SC });
  return ctw(str, size) / HS_SC;
}
// LEVEL-CARD NAMES (2026-11-26, the user: the name's "text and font size don't match the border", "names are too tiny and not
// centred", "make sure it blends well with the card"). The name is sized from its own bar (letters 0.68 of its height), centred
// both ways in it, and drawn in inks taken from that card's frame (HS_INK: a light top, the main tone, and an outline in the
// bar's darkest colour). A long name first tightens its spacing, may shrink to 85%, and past that the card's short name is used.
const HS_INK = {
  dark: { top: '#fff4ff', mid: '#d6bcff', line: '#14062a' }, twilight: { top: '#fff4ff', mid: '#e8c8ff', line: '#14062a' },
  holy: { top: '#fffbe6', mid: '#ffd24a', line: '#3a2406' }, thanks: { top: '#fff6dc', mid: '#ffcf6a', line: '#3e0a12' },
  star: { top: '#ffffff', mid: '#cfe6ff', line: '#101a40' }, moon: { top: '#ffffff', mid: '#c8ccda', line: '#34080f' } };
const hsInk = c => HS_INK[hsTheme(c)] || HS_INK.dark;
function hsNameFit(str, short, bw, bh) {
  // (NATIVE RESOLUTION 2026-11-28: letter spacing in RES_LOOK units, the 2x it was tuned at, so the title fits the same at any RES)
  const fs0 = bh * 0.68, room = bw - bh * 0.5, W = (s, fs, sp) => { ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; };
  for (const s of [str, short].filter(Boolean)) for (const [k, sp] of [[1, 0.06], [1, 0.02], [0.93, 0.02], [0.85, 0.02]]) { const w = W(s, fs0 * k, sp); if (w <= room) return { str: s, fs: fs0 * k, sp, w }; }
  const s = short || str; let fs = fs0 * 0.85; while (fs > 4 && W(s, fs, 0.02) > room) fs -= 0.25; return { str: s, fs, sp: 0.02, w: W(s, fs, 0.02) };
}
function hsNameText(str, cx, cy, fs, sp, ink) {
  ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const y = cy + fs * 0.05;
  ctx.globalAlpha = 0.55; ctx.fillStyle = ink.line; ctx.fillText(str, cx + fs * 0.05, y + fs * 0.09); ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1, fs * 0.2); ctx.strokeStyle = ink.line; ctx.strokeText(str, cx, y);
  const g = ctx.createLinearGradient(0, y - fs * 0.45, 0, y + fs * 0.45); g.addColorStop(0, ink.top); g.addColorStop(0.5, ink.mid); g.addColorStop(1, shade(ink.mid, -0.12));
  ctx.fillStyle = g; ctx.fillText(str, cx, y); ctx.restore();
}
// a soft dark shade behind words laid over bright art (the holy banner's cloud): no edge, just enough to read them
function hsSoftShade(cx, cy, rw, rh) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, rh / rw); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
  g.addColorStop(0, 'rgba(14,10,34,0.78)'); g.addColorStop(0.6, 'rgba(14,10,34,0.5)'); g.addColorStop(1, 'rgba(14,10,34,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function hsReplay(L, x, y, sc) {
  for (const t of L.texts || []) {
    const px = x + t.x * sc, py = y + t.y * sc;
    if (t.shade && t.col !== 'HSNAME') hsSoftShade(px, py, Math.min(t.maxW || 999, ctw(t.str, t.size)) * 0.62 + 8, t.size * 0.95);
    if (t.col === 'HSNAME') { const sz = hsNameFit(t.str, t.short, t.bw * sc, t.bh * sc); if (t.shade) hsSoftShade(px, py, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, px, py, sz.fs, sz.sp, t.ink); }
    else if (t.col === 'NAME') cardNameText(t.str, px, py, t.maxW || 999, t.size / 1.1, 8, 0);
    else ct(t.str, px, py, t.col, t.size, t.align);
  }
}
// the gauge: square blocks in the gold track, each with a light top row and a dark bottom row, empty ones in the panel's blue
// THE KILLS BAR (2026-12-05, the user: "is the exp bar for level card not centered for the exp bar frame", then BUILD IT). The
// inside of each big frame's bar, measured from its art (the dark trough between the bar's light top line and its lower line):
// [left, top, right, bottom] in the frame's units. The old track boxes were typed by eye: the Armoury's sat on the rim above
// the bar, the Star/Moon/Holy/Thanks ones took in part of the top line, and the Chain's thin bar rounded its blocks down
// onto the lower line. The blocks are now drawn on the screen in whole device pixels, centred both ways in the measured inside,
// with the same share of margin on every card (DESIGN.md: RULE, place things inside frame art from measured pixels).
const HS_BAR = {
  'assets/card_frame_pixel.png': [6.7, 120.9, 116.9, 122.9], 'assets/card_frame_holy_pixel.png': [44, 809.5, 792, 828],
  'assets/card_frame_thanks_pixel.png': [39, 822, 796, 841], 'assets/card_frame_star_pixel.png': [33, 824.5, 799, 842.5],
  'assets/card_frame_heart_pixel.png': [33, 824.5, 799, 842.5], 'assets/card_frame_moon_pixel.png': [36, 826.5, 805, 845.5],
  'assets/card_frame_portrait_pixel.png': [226, 766, 568, 782], 'assets/card_frame_armoury_pixel.png': [23, 574.5, 561, 587.5],
  'assets/card_frame_chain_pixel.png': [45, 575.5, 539, 588.5] };
function hsBarDraw(F, x, y, k, f, pal) {
  const B = HS_BAR[F.src]; if (!B) return;
  // (while a card turns over the canvas is squeezed sideways: then it is drawn in the canvas's own units, unsnapped)
  const T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0, T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a, rd = v => dev ? Math.round(v) : v;
  const X0 = (x + B[0] * k) * s + T.e, X1 = (x + B[2] * k) * s + T.e, Y0 = (y + B[1] * k) * s + T.f, Y1 = (y + B[3] * k) * s + T.f;
  const art = F.grid * k * s, Hd = Y1 - Y0, m = Math.max(1, rd(Hd * 0.2)), bh = Math.max(2, rd(Hd - 2 * m)), by = rd((Y0 + Y1) / 2 - bh / 2);
  const bw = Math.max(3, rd(art * 4)), gap = Math.max(1, rd(art)), mx = Math.max(m, rd(art)), W = X1 - X0 - 2 * mx;
  const n = Math.max(4, Math.floor((W + gap) / (bw + gap))), bx0 = rd(X0 + (X1 - X0 - (n * (bw + gap) - gap)) / 2), on = Math.round(Math.min(1, f) * n), row = Math.max(1, rd(bh * 0.2));
  ctx.save(); if (dev) ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const bx = bx0 + i * (bw + gap), C = i < on ? pal : null;
    ctx.fillStyle = C ? C.mid : HSX.empty.mid; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = C ? C.hi : HSX.empty.top; ctx.fillRect(bx, by, bw, row);
    if (C) { ctx.fillStyle = C.lo; ctx.fillRect(bx, by + bh - row, bw, row); }
  }
  ctx.restore();
}
function hsPxGauge(g, x, y, w, h, f, pal, ls) {
  const bw = 4 * ls, gap = ls, n = Math.max(4, Math.floor((w + gap) / (bw + gap))), x0 = Math.round(x + (w - (n * (bw + gap) - gap)) / 2), on = Math.round(f * n);
  for (let i = 0; i < n; i++) {
    const bx = x0 + i * (bw + gap), C = i < on ? pal : null;
    g.fillStyle = C ? C.mid : HSX.empty.mid; g.fillRect(bx, y, bw, h);
    g.fillStyle = C ? C.hi : HSX.empty.top; g.fillRect(bx, y, bw, ls);
    if (C) { g.fillStyle = C.lo; g.fillRect(bx, y + h - ls, bw, ls); }
  }
}
const HS_LAYER = new Map();
function hsLayer(key, w, h, draw) {
  let L = HS_LAYER.get(key); if (L) return L;
  if (HS_LAYER.size > 40) HS_LAYER.clear();
  L = document.createElement('canvas'); L.width = w; L.height = h; const g = L.getContext('2d'); g.imageSmoothingEnabled = false; g.hsTexts = []; draw(g); L.texts = g.hsTexts; HS_LAYER.set(key, L); return L;
}
function hsBlitLayer(L, x, y, w, h) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(L, x, y, w, h); ctx.imageSmoothingEnabled = sm; hsReplay(L, x, y, w / L.width); }
// the big card's layer
function hsLayerBig(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['big', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.bare ? 1 : 0, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  // text sizes: gb (headings: one art pixel per font pixel) and gm (the rest, two thirds of that), never mixed by shrinking
  const gb = ls, gm = Math.max(1, Math.round(ls * 2 / 3));
  return hsLayer(key, aw * ls, ah * ls, g => {
    if (opt.bare) return;
    const T = (str, r, col, size, align = 'center') => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, align === 'center' ? (x0 + x1) / 2 : align === 'right' ? x1 - 2 * ls : x0 + 2 * ls, (y0 + y1) / 2, size * ls, col, align, x1 - x0 - 4 * ls); };
    { const [x0, y0, x1, y1] = R(F.name);   // the name: sized and centred in its own bar, in the card's own inks (hsNameText)
      (g.hsTexts = g.hsTexts || []).push({ str: cardName(c), short: HS_SHORT[hsTheme(c)] || '', x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0, shade: holy }); }
    T(`LV ${L}`, F.plaque, HSX.cream, gb / ls);
    T(`${sp.name} · ${ELEMENTS[sp.el].name}`, F.spell, HSX.cream, gm / ls);
    // (a frame whose bar was measured, HS_BAR, gets its blocks from hsBarDraw on the screen instead, centred in device pixels)
    if (!HS_BAR[F.src]) { const [x0, y0, x1, y1] = R(F.track); hsPxGauge(g, x0 + ls, y0 + ls, x1 - x0 - 2 * ls, Math.max(2 * ls, y1 - y0 - 2 * ls), Math.min(1, Hk / need), pal, ls); }
    // the panel: the count, the heading, the six powers as diamonds, the next power, the passive, and "for ever"
    const [bx0, by0, bx1] = R(F.blurb), [lx0, , lx1, ly1] = R(F.ladder), mid = (bx0 + bx1) / 2, lmid = (lx0 + lx1) / 2, rows = 6, step = (ly1 - by0) / (rows + 0.4);
    let yy = by0 + step * 0.55;
    hsPxText(g, `${Hk} / ${need} kills`, mid, yy, gm, HSX.cream, 'center'); yy += step;
    hsPxText(g, `LV ${L}  >  LV ${L + 1}`, lmid, yy, gb, HSX.gold, 'center', lx1 - lx0); yy += step;
    { const LAD = hsLadder(c), n = LAD.length, dw = 5 * ls, gap = 3 * ls, x0 = Math.round(lmid - (n * (dw + gap) - gap) / 2);
      LAD.forEach(([lv], i) => hsIcon(g, 'dia', x0 + i * (dw + gap), yy - dw / 2, ls, L >= lv ? [pal.mid, pal.hi, pal.lo] : [HSX.dim, '#7a7498', '#3a3458'])); }
    yy += step;
    const next = hsLadder(c).find(([lv]) => lv > L), pv = cardPassives(c)[0];
    hsPxText(g, hsTheme(c) === 'heart' && typeof heartNextAt === 'function' ? `Next node: level ${heartNextAt(L)}` : next ? `Next: ${next[1]}` : `More power every level`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    if (pv) hsPxText(g, `${HS_SPECIES[hsTheme(c)] && pv.trait ? pv.trait : PASSIVES[pv.id].name} ${(PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0]}`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    // "∞ grows without end": the ∞ and the words laid out together and centred in the panel (2026-12-05, the user: on the War God's
    // Armoury the words ran under the stat box; its ladder box reached past the plate's drawn edge, invcards.js). Words that still
    // don't fit at the smallest size say "grows forever".
    { const iw = 9 * ls, gp = 2 * ls, room = lx1 - lx0 - iw - gp - ls;
      let str = 'grows without end'; if (ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC > room) str = 'grows forever';
      const tw = Math.min(room, ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC), xs = Math.round(lmid - (iw + gp + tw) / 2);
      hsPxText(g, str, xs + iw + gp + tw / 2, yy, gm, HSX.gold, 'center', room); hsIcon(g, 'inf', xs, yy - 2.5 * ls, ls, holy ? [pal.mid, pal.hi, pal.lo] : null); }
    // the stat plate: a pixel sword, drop and hourglass beside their numbers
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, gm, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, ih = HS_ICON[icon].length * ls, tw = hsTW(g, str, gm), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (iw + 2 * ls + tw <= x1 - x0 - 4 * ls) { const sx = Math.round(cx - (iw + 2 * ls + tw) / 2); hsIcon(g, icon, sx, Math.round(cy - ih / 2), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, gm, HSX.cream, 'left'); }
      else { const top = Math.round(cy - (ih + 2 * ls + hsSize(gm) / HS_SC) / 2); hsIcon(g, icon, Math.round(cx - iw / 2), top, ls); hsPxText(g, str, cx, top + ih + 2 * ls + hsSize(gm) / HS_SC / 2, gm, HSX.cream, 'center', x1 - x0 - 2 * ls); } };   // (a narrow cell: the icon above its number)
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, gm, HSX.cream, 'center', x1 - x0 - 4 * ls); };   // (the Goddess's Heart is never cast: its web, not a spell)
      T(F.pow, `◆${W.nodes}`); T(F.mp, `LV${W.next}`); T(F.cd, W.best); }
    else { stat(F.pow, 'sword', String(spellPow(sp))); stat(F.mp, 'drop', String(sp.mp)); stat(F.cd, 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
  });
}
// the small card's layer (not at icon size: there the plain badge and big numbers stay)
function hsLayerMini(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['mini', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.name === false ? 0 : 1, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  return hsLayer(key, aw * ls, ah * ls, g => {
    const T = (str, r, col, size) => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, size * ls, col, 'center', x1 - x0 - 4 * ls); };
    const NM = (str, short, r) => { const [x0, y0, x1, y1] = R(r); (g.hsTexts = g.hsTexts || []).push({ str, short, x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0 }); };
    if (opt.name !== false) NM(cardName(c), HS_SHORT[hsTheme(c)] || cardName(c).split(' ')[0], F.name);   // (the small card: name and LV in the card's own inks, sized from their bars, like the big card)
    NM(`LV ${L}`, '', F.tag);
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, ls * 1.4, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, cy = (y0 + y1) / 2, sx = Math.round((x0 + x1) / 2 - (iw + 2 * ls + hsTW(g, str, ls * 1.4)) / 2);
      hsIcon(g, icon, sx, Math.round(cy - 3.5 * ls), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, ls * 1.4, HSX.cream, 'left', x1 - sx - iw - 4 * ls); };
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, ls * 1.4, HSX.cream, 'center', x1 - x0 - 4 * ls); };
      T(F.cells[0], `◆${W.nodes}`); T(F.cells[1], `LV${W.next}`); T(F.cells[3], W.bestV); T(F.cells[2], W.bestName); }
    else { stat(F.cells[0], 'sword', String(spellPow(sp))); stat(F.cells[1], 'drop', String(sp.mp)); stat(F.cells[3], 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
    const gr = F.bar || F.cells[2], [x0, y0, x1, y1] = R(gr), gh = Math.max(3 * ls, Math.min(y1 - y0 - 2 * ls, 5 * ls));
    hsPxGauge(g, x0 + 2 * ls, Math.round((y0 + y1) / 2 - gh / 2), x1 - x0 - 4 * ls, gh, Math.min(1, Hk / need), pal, ls);
    if (F.bar) { const pv = cardPassives(c)[0]; if (pv) { const [x0, y0, x1, y1] = R(F.cells[2]), v = (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0], tw = hsTW(g, v, ls * 1.4), sx = Math.round((x0 + x1) / 2 - (tw + 7 * ls) / 2), cy = (y0 + y1) / 2;
      hsIcon(g, 'dia', sx, Math.round(cy - 2.5 * ls), ls, [pal.mid, pal.hi, pal.lo]); hsPxText(g, v, sx + 7 * ls, cy, ls * 1.4, HSX.cream, 'left'); } }
  });
}
// the big card (info page, summon reveal, fusion)
function drawHollowCardBig(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameBig(c), im = img(F.src);
  if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, detail = w >= 100, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, pr] = F.port, r = (pr + F.grid) * k; hsPortrait(F, P, x + pcx * k, y + pcy * k, r, r, k * F.grid, now, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, opt.sel);
  if (F.runes && detail) hsRunes(F, x, y, k, u);
  hsOrbInf(F, x, y, k, c);
  hsBlitLayer(hsLayerBig(c, F, P, perArt >= 1.6 ? 3 : perArt >= 1 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (!opt.bare) { const L = c.hl.lv || 1; hsBarDraw(F, x, y, k, (c.hl.k || 0) / HSOUL.need(L), P === HS_HOLY ? HSX.holy : HSX.dark); }
  if (opt.badge) { const gx = x + w - 10 * u, gy = y + 10 * u; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(gx, gy, Math.max(4, 8 * u), 0, Math.PI * 2); ctx.fill(); ct(opt.badge, gx, gy + 0.3, '#2a1404', Math.max(4, 8 * u)); }
  ctx.restore(); return true;
}
// the small card (collection grid, deck board, card strip, picker)
// LIST2 item 17 (2026-11-28): the small frames have quarter-size copies (tools/make_mini_quarter.py, <name>_q4.png). A card
// drawn no wider on screen than the copy uses it, so the full ~850 px picture is only decoded for a big small card; a copy that
// fails to load falls back to the full picture, and a full picture not loaded yet borrows the copy if that one is ready.
const HS_Q4 = new Set(['assets/mini_frame_pixel.png', 'assets/mini_frame_holy_pixel.png', 'assets/mini_frame_thanks_pixel.png', 'assets/mini_frame_star_pixel.png', 'assets/mini_frame_moon_pixel.png', 'assets/mini_frame_heart_pixel.png']);
const hsReady = i => !!(i && i.complete && i.naturalWidth);
function hsMiniImg(F, w) {
  const qs = HS_Q4.has(F.src) ? F.src.replace(/\.png$/, '_q4.png') : null;
  if (qs) { const q = img(qs), qw = hsReady(q) ? q.naturalWidth : Math.round(w * RES);
    if (w * RES <= qw) { if (hsReady(q)) return q; if (!q.tries) { const f = IMGS[F.src]; return hsReady(f) ? f : null; } }
    else { const f = img(F.src); if (hsReady(f)) return f; if (hsReady(q)) return q; return null; } }
  const f = img(F.src); return hsReady(f) ? f : null;
}
function drawHollowMini(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameMini(c);
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const im = hsMiniImg(F, w); if (!im) return false;
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, B = r => [x + r[0] * k, y + r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k];
  const L = c.hl.lv || 1, sp = cardSpell(c), pow = spellPow(sp), small = w < 64, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, rx, ry] = F.port; hsPortrait(F, P, x + pcx * k, y + pcy * k, (rx + F.grid) * k, (ry + F.grid) * k, k * F.grid, 0, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, false);
  if (opt.sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2); }
  // (no ∞ on the small card: too small to see, the user asked it gone 2026-11-27; the big card and its back keep theirs)
  if (small) {   // icon size (2026-11-26, the user: "4 squares at the bottom but 2 big numbers, it doesn't look good"): one value in
    // each square, centred in it and sized from it (never under 7 px), the level in its own tag, all in the card's own inks
    const ink = hsInk(c), pv = cardPassives(c)[0], pvs = pv ? (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0] : '';
    const put = (r, str, col) => { if (!str) return; const [cx, cy, cw, ch] = B(r), sz = hsNameFit(str, '', cw, ch), fs = Math.max(7, sz.fs); hsNameText(str, cx + cw / 2, cy + ch / 2, fs, sz.sp, col ? { ...ink, mid: col, top: shade(col, 0.45) } : ink); };
    { const G = hsInfGeom(F, x, y, k), [bx, , bw] = B(F.lvbox || F.tag), fs = Math.max(7, G.h / 0.7), lv = ctw(`LV ${L}`, fs) <= bw - 2 ? `LV ${L}` : String(L);   // (the level: in the top-right box on the orb's row, centred on the ∞'s line, as tall as it)
      hsNameText(lv, Math.round(bx + bw / 2), G.cy, fs, 0.02, ink); }
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c); put(F.cells[0], `◆${W.nodes}`); put(F.cells[1], `LV${W.next}`, '#8fd8ff'); put(F.cells[2], W.bestShort); put(F.cells[3], W.bestV); }
    else { put(F.cells[0], String(pow), '#ffd58a'); put(F.cells[1], String(sp.mp), '#8fd8ff'); put(F.cells[2], pvs); put(F.cells[3], `${(sp.cd / 1000).toFixed(1)}s`); }
  } else hsBlitLayer(hsLayerMini(c, F, P, perArt >= 1.6 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (opt.badge) dcKeyGem(opt.badge, x + F.badge[0] * k, y + F.badge[1] * k, Math.max(6, 16 * w / 215));
  ctx.restore(); return true;
}
{ const big = drawCardFrameArt; drawCardFrameArt = (c, ...a) => c && c.hl ? drawHollowCardBig(c, ...a) : big(c, ...a); }
{ const mini = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => c && c.hl ? drawHollowMini(c, ...a) : mini(c, ...a); }
// LIST2 item 17 (2026-11-28): the frames are no longer asked for at start (~80 MB of pixels for every level card's frames); each
// loads the first time a level card is drawn, and until then that card draws the plain card frame for a moment

// ---- THE BACK OF THE LEVEL CARD (2026-11-26, the user: "back side of the card shows all info on the unlocked skills and
// their stats"). In the card's big view (the info popup) a tap on the card, or B, turns it over with a short flip
// (HS_VIEW: which card, which side, when it turned). The back keeps the card's own frame, darkened under a panel listing
// every power of Hollow Eclipse in level order: what it does and its numbers, worked out from the card's spell and the
// hero's own spell strength (castSpell: base = power x spellMult), the ones not reached yet dimmed with the level that
// wakes them. Under the list: the whole cast's damage, MP, cooldown, and the MP it gives back.
let HS_VIEW = null;
const HS_FLIP_MS = 320;
// the powers, as hollowSoulCast casts them: [level, name, what it does, damage share of the base or null, hits]
// (the Holy Goddess's Radiant Eclipse does the same in light: its own names for each step, same numbers)
const HS_POWERS_HOLY = [['Three holy smites', 'a lance of light from each'], ['The light folds in', 'the finale, growing every level'], ['Purifying pull', null],
  ['Divine beams', 'three pillars of light'], ['Falling swords', 'a ring of holy swords'], ['Pillars of light', 'on up to six foes, with its status'], ['Time stops', 'a clock shatters before it all begins']];
const HS_POWER_SETS = {};
const HS_POWERS = [
  [1, 'Three shadow Sages', 'a burst of night from each', 0.4, 3],
  [1, 'The void folds in', L => `the finale, growing every level`, L => 1 + L * 0.08, 1],
  [3, 'Gravity well', L => `pulls in foes within ${110 + L * 6} px`, null, 0],
  [5, 'Void rifts', 'three tears in the air', 0.3, 3],
  [7, 'Shadow spikes', 'a ring that throws foes up', 0.5, 1],
  [8, 'Shadow tendrils', 'seize up to six foes, with its status', 0.3, 6],
  [10, 'Time stops', 'a clock shatters before it all begins', null, 0],
];
function hsBase(c) {
  const sp = cardSpell(c), p = window.GAME && GAME.world && GAME.world.player;
  return Math.round(sp.power * (p && typeof spellMult === 'function' ? spellMult(p, sp) : 1));
}
function drawHollowBack(c, x0, y0, w0, h0, now) {
  const P = hsPal(c), holy = P === HS_HOLY, F = hsFrameBig(c), im = img(F.src); if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, L = c.hl.lv || 1, sp = cardSpell(c), base = hsBase(c);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h);
  const [nx, ny, nw, nh] = [x + F.name[0] * k, y + F.name[1] * k, (F.name[2] - F.name[0]) * k, (F.name[3] - F.name[1]) * k];
  // the panel over everything under the banner, in the card's own dark blue with a gold edge
  const px = x + 6 * u, py = ny + nh + 5 * u, pw = w - 12 * u, ph = y + h - py - 6 * u;
  { const PN = HS_PANEL[hsTheme(c)]; hsGoldBox(ctx, px, py, pw, ph, k * F.grid, PN ? PN.fill : holy ? '#14122e' : '#0e0a20', PN && PN.edge); }   // (the frame's own pixel border)
  { const sz = hsNameFit(sp.name, '', nw, nh); if (holy) hsSoftShade(nx + nw / 2, ny + nh / 2, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, nx + nw / 2, ny + nh / 2, sz.fs, sz.sp, hsInk(c)); }
  hsOrbInf(F, x, y, k, c);
  // (the words stay inside the pixel border: its five art pixels, plus a little room)
  const bd = 5 * k * F.grid, pad = bd + 4 * u, iw = pw - 2 * pad, s1 = Math.max(7, 8.6 * u), s2 = Math.max(7, 7.4 * u), lx = px + pad, rx = px + pw - pad;
  let yy = py + bd + 8 * u;
  { const hd = hsTheme(c) === 'heart' ? `LEVEL ${L}  ·  its passive web` : `LEVEL ${L}  ·  ${ELEMENTS[sp.el].name}  ·  base ${base}`; ct(hd, px + pw / 2, yy, HSX.gold, fitSize(hd, iw, s1)); } yy += 13 * u;
  let total = 0;
  for (const [pi, [lv, name0, what0, share, hits]] of (HS_POWER_SETS[hsTheme(c)] || HS_POWERS).entries()) {
    const HN = hsTheme(c) === 'holy' && HS_POWERS_HOLY[pi], name = HN ? HN[0] : name0, what = HN && HN[1] ? HN[1] : what0, on = L >= lv, sh = typeof share === 'function' ? share(L) : share, txt = typeof what === 'function' ? what(L) : what;
    const head = `${on ? '◆' : '◇'} LV ${lv}  ${name}`, dmg = sh ? `${hits > 1 ? hits + ' x ' : ''}${Math.round(base * sh)}` : '';
    if (on && sh) total += Math.round(base * sh) * (lv === 8 ? 1 : hits);   // (tendrils counted on one foe)
    ct(head, lx, yy, on ? HSX.cream : 'rgba(200,184,232,0.45)', fitSize(head, iw - 44 * u, s1), 'left');
    if (dmg) ct(dmg, rx, yy, on ? (holy ? '#ffe28a' : '#ffb0d8') : 'rgba(200,184,232,0.4)', s1, 'right');
    yy += s1 * 1.15;
    ct(on ? txt : `wakes at level ${lv}`, lx + 9 * u, yy, on ? HSX.soft || '#c8b8e8' : 'rgba(200,184,232,0.35)', fitSize(on ? txt : `wakes at level ${lv}`, iw - 10 * u, s2), 'left', false);
    yy += s2 * 1.5;
  }
  const beyond = hsTheme(c) === 'heart' ? 'Grows without end: a new node every few levels' : `Grows without end: power x${hsoulPow(L).toFixed(2)}`;
  hsInfinity(lx + 4 * u, yy, 4.5 * u, Math.max(0.6, 1.1 * u), holy ? HSX.gold : '#7fe8ff');
  ct(beyond, lx + 12 * u, yy, HSX.cream, fitSize(beyond, iw - 14 * u, s2), 'left', false); yy += s2 * 1.7;
  ctx.fillStyle = 'rgba(255,210,74,0.35)'; ctx.fillRect(lx, yy - s2 * 0.8, iw, Math.max(1, u));
  const foot = hsTheme(c) === 'heart' && typeof heartWeb === 'function' ? [`${heartWeb(c).nodes} nodes lit in its web`, `next node at level ${heartWeb(c).next}  ·  never cast, always counts`] : [`Whole cast ~${total} damage`, `${sp.mp} MP  ·  ${(sp.cd / 1000).toFixed(1)}s  ·  ${HS_FOOT[hsTheme(c)] ? HS_FOOT[hsTheme(c)](L) : `gives back ${10 + L}% MP`}`];
  ct(foot[0], px + pw / 2, yy + s1 * 0.4, HSX.gold, fitSize(foot[0], iw, s1)); ct(foot[1], px + pw / 2, yy + s1 * 1.6, HSX.cream, fitSize(foot[1], iw, s2));
  yy += s1 * 3;   // (then the card's passives, by their own names: the Thank You card's are its jokes)
  for (const pv of cardPassives(c)) { if (yy > py + ph - bd - s2) break; const t2 = `◆ ${pv.trait || PASSIVES[pv.id].name}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1))}`; ct(t2, lx, yy, HSX.cream, fitSize(t2, iw, s2), 'left', false); yy += s2 * 1.35; }
  ctx.restore(); return true;
}
// the flip: the card squeezes to an edge and opens on its other side
{ const front = drawHollowCardBig; drawHollowCardBig = (c, x0, y0, w0, h0, now, opt = {}) => {
  const V = HS_VIEW && c && HS_VIEW.uid === c.uid && w0 >= 100 ? HS_VIEW : null; if (!V) return front(c, x0, y0, w0, h0, now, opt);
  const t = Math.min(1, (performance.now() - V.t) / HS_FLIP_MS), back = t < 0.5 ? !V.back : V.back, sx = Math.max(0.03, Math.abs(Math.cos(t * Math.PI)));
  ctx.save(); ctx.translate(x0 + w0 / 2, 0); ctx.scale(sx, 1); ctx.translate(-(x0 + w0 / 2), 0);
  const ok = back ? drawHollowBack(c, x0, y0, w0, h0, now) : front(c, x0, y0, w0, h0, now, opt);
  ctx.restore(); return ok;
}; }
// the info popup: tap the card or press B to turn it; a hint under it; the view forgets the card when the popup closes
{ const up = updateCardPopup; updateCardPopup = (game, m) => {
  const st = cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl) {
    if (!HS_VIEW || HS_VIEW.uid !== c.uid) HS_VIEW = { uid: c.uid, back: false, t: 0 };
    if (hit('KeyB') || clicked(POP.x, POP.y, POP.W, POP.H)) { HS_VIEW.back = !HS_VIEW.back; HS_VIEW.t = performance.now(); if (typeof SFX !== 'undefined' && SFX.click) SFX.click(); return; }
  } else HS_VIEW = null;
  const r = up(game, m); if (m.open == null) HS_VIEW = null; return r;
}; }
{ const dp = drawCardPopup; drawCardPopup = (game, m, c, now) => {
  const r = dp(game, m, c, now);
  if (c && c.hl) ct(HS_VIEW && HS_VIEW.back ? 'Tap the card (B) to turn it back' : 'Tap the card (B) to see its powers', POP.x + POP.W / 2, POP.y + POP.H + 7, '#e8dcc8', 7.4);
  return r;
}; }

;
// ==== js/thankyou.js ====
'use strict';
// THE THANK YOU CARD (2026-11-26, the user: "a thank you for playing card with an extremely good but funny passive/stats, and
// the ability shows a kind of thank you"; "rank isn't SSS, it's a level card"). A LEVEL card like the goddesses (hollowsoul.js):
// no rank, levels for ever from kills, one per player. Every player gets it once, in a letter in the mailbox. Its art is the
// little Puddle Slime ('006'), bowing. Its spell THANK YOU! costs 1 MP and cools in 4 s, hits hard for a card that silly, and
// says thank you: a bow, confetti, hearts and kind words over every foe it touches, and a little healing. It grows by level
// like Hollow Eclipse (TY_LADDER). Its passives are five real ones at half again their strength, with funny names.
const TY = { sp: 'tyfp', key: 'thanksCard', pow: 2.5, mp: 1, cd: 4000, heal: 0.08, col: '#ffb8e0', mul: 1.5,
  confetti: ['#ff6a8a', '#ffd24a', '#7fe8ff', '#9aff8a', '#c8a0ff', '#ffffff'],
  words: ['thank you!', 'thanks!', 'you rock!', 'see you tomorrow!', 'you\'re the best!', 'thanks for playing!', 'sweet dreams!'] };
SPECIES[TY.sp] = { name: 'Thank You for Playing!', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'hide', trait: 'Warm Fuzzies',
  spell: { n: 'Thank You!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'thanks', mp: TY.mp, cd: TY.cd, always: true,
    d: 'The little slime bows to everyone near you: confetti, hearts and a hit that says thanks, and you feel a bit better', short: 'Thank You!: a bow, confetti and hearts for every foe, and a little healing for you.' } };
if (D.monsters && D.monsters['006']) D.monsters[TY.sp] = D.monsters['006'];
HS_NAMES.thanks = 'Thank You for Playing!'; HS_SHORT.thanks = 'Thank You!'; HS_SPECIES.thanks = TY.sp; HS_PALS.thanks = HS_HOLY;   // (gold inks and gauge; its own frames below)
// its own frames (2026-11-26, Gemini's pixel art from the user: a rune ring with two crossed swords and a red ribbon, a sword in the
// stone, pink and cream behind; cut by tools/cut_pixel_frames.py, its runes found by tools/holy_runes.py, gold mode), measured
// in the pictures' own pixels. Its runes glow one by one on the big card like the holy card's.
HS_FRAMES.thanks = {
  big: { src: 'assets/card_frame_thanks_pixel.png', W: 833, H: 1266, grid: 6.362, pixel: true, runes: 'card_frame_thanks_pixel', name: [159, 48, 646, 136], orb: [745.6, 89.2, 52.7],
    plaque: [567, 183, 813, 275], port: [288, 437, 165], spell: [20, 713, 817, 783], track: [37, 817, 797, 842], blurb: [37, 850, 810, 965], ladder: [37, 970, 530, 1245], cols: 1,
    pow: [558, 997, 675, 1100], mp: [692, 997, 812, 1100], cd: [558, 1120, 812, 1233], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_thanks_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [94, 84.5, 55.2], tag: [667, 25, 850, 142], port: [439, 381, 176, 176],
    name: [197, 25, 642, 125], bar: [17, 655, 858, 717], cells: [[33, 747, 430, 942], [447, 747, 853, 942], [33, 958, 430, 1150], [447, 958, 853, 1150]], badge: [700, 560] } };
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
HS_FOOT.thanks = L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}%`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.thanks = [[1, 'A polite bow'], [3, 'Confetti cannon'], [5, 'Group hug'], [7, 'Standing ovation'], [8, 'Fan mail'], [10, 'See you tomorrow!']];
HS_POWER_SETS.thanks = [
  [1, 'A polite bow', 'a thank-you hit on every foe near you', 1, 1],
  [1, 'Feel-good', L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}% of your HP`, null, 0],
  [3, 'Confetti cannon', 'five pops of confetti', 0.25, 5],
  [5, 'Group hug', 'pulls foes in close for a hug', null, 0],
  [7, 'Standing ovation', 'foes jump up out of their seats', 0.5, 1],
  [8, 'Fan mail', 'hearts fly to up to six foes', 0.35, 6],
  [10, 'See you tomorrow!', L => `a last big wave goodbye, growing every level`, L => 1 + L * 0.08, 1],
];
// its numbers: much stronger than a card that silly has any right to be, for 1 MP
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === TY.sp) { s.power = Math.round(s.power * TY.pow); s.mp = TY.mp; s.cd = TY.cd; s.name = 'Thank You!'; s.el = 'holy'; } return s; }; }
// its passives: five real ones, half again as strong, with funny names
{ const base = cardPassives; cardPassives = c => c && c.sp === TY.sp ? [['hide', 'Warm Fuzzies'], ['crit', 'Standing Ovation'], ['vamp', 'Group Hug'], ['evade', 'Humble Bow'], ['frenzy', 'Too Excited to Wait']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: TY.mul, trait })) : base(c); }
// THE SPELL
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'thanks' ? thankYouCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function thankYouCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost), el = 'holy', col = TY.col;
  const opts = (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 40 }, extra);
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  const confetti = (x, y, d, n = 10) => world.timers.push({ t: d, fn: () => { for (const c2 of TY.confetti) impactBurst(world, x + rand(-10, 10), y + rand(-8, 4), c2, Math.ceil(n / 3), rand(-1, 1), -1); } });
  a.castLen = 600; a.invuln = Math.max(a.invuln || 0, 500);
  world.spellName = { str: L >= 10 ? 'THANK YOU FOR PLAYING!' : 'THANK YOU!', col, t: 2000, team: a.team, big: true };
  say(a.x, a.y - 52, 0, '♥ thank you! ♥', '#ffffff');
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 120 + L * 4);
  // a polite bow: a soft ring, a heart over the hero, and a thank-you hit on every foe near
  fx('xf_stars', a.x, a.y - 12, 1, 60); fx('xf_heart', a.x, a.y - 40, 0.9, 120);   // (the bow: a burst of stars and a heart over the hero; free packs, tools/build_extra_fx.py)
  world.rings.push({ x: a.x, y: a.y, r: 60, t: -100, col }, { x: a.x, y: a.y, r: 36, t: -160, col: '#ffffff' });
  foes.forEach((o, i) => { const d = 200 + i * 60; say(o.x, o.y - 34, d, pick(TY.words)); confetti(o.x, o.y - 14, d, 6); fx('xf_hit_white', o.x, o.y - 12, 0.9, d); strike(world, a, o.x, o.y, 22, d, opts({ base: b * 1 })); });
  // feel-good: a little healing for you
  world.timers.push({ t: 300, fn: () => { if (!a.dead) heal(world, a, Math.round(a.maxHp * (TY.heal + L * 0.005))); } });
  if (L >= 3) for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2, x = a.x + Math.cos(an) * 50, y = a.y + Math.sin(an) * 30, d = 450 + k * 90; confetti(x, y, d, 12); fx('xf_firework', x, y - 10, 0.55, d); strike(world, a, x, y, 26, d, opts({ base: b * 0.25, pop: 120 })); }
  if (L >= 5) world.timers.push({ t: 520, fn: () => { for (const o of foes) if (!o.dead && !o.heavy) { o.x += (a.x - o.x) * 0.35; o.y += (a.y - o.y) * 0.35; } fx('xf_heart', a.x, a.y - 30, 1.1, 0); say(a.x, a.y - 64, 0, 'group hug!', '#ffd24a'); } });
  if (L >= 7) { strike(world, a, a.x, a.y, 70, 800, opts({ base: b * 0.5, launch: 200, pop: 160 })); say(a.x, a.y - 76, 800, 'standing ovation!', '#ffd24a'); confetti(a.x, a.y - 20, 820, 18); fx('xf_firework', a.x, a.y - 20, 1, 800); fx('xf_stars', a.x, a.y - 10, 1.1, 860); }
  if (L >= 8) foes.slice(0, 6).forEach((o, i) => { const d = 950 + i * 70; say(o.x, o.y - 46, d, '♥', '#ff6a8a'); fx('xf_heart', o.x, o.y - 24, 0.7, d); strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35 })); });
  if (L >= 10) { const d = 1250; fx('xf_firework', a.x, a.y - 30, 1, d); fx('xf_firework', a.x - 40, a.y - 50, 0.7, d + 180); fx('xf_firework', a.x + 40, a.y - 50, 0.7, d + 320); fx('xf_magic_holy', a.x, a.y - 8, 1.2, d + 60); confetti(a.x, a.y - 24, d + 80, 24); say(a.x, a.y - 88, d, 'see you tomorrow!', '#ffffff');
    world.timers.push({ t: d + 100, fn: () => { world.shake = Math.max(world.shake || 0, 3); world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }); } });
    strike(world, a, a.x, a.y, 110, d + 150, opts({ base: b * (1 + L * 0.08), pop: 220 })); }
  // (no pickup ding on every cast: it comes every 4 s; the user: "annoying seeing that pop up with the ding sound", 2026-11-27)
}
// THE LETTER: every player gets the card once, as soon as this reaches their save
const TY_MAIL = { key: TY.key, title: 'Thank you for playing!', text: 'From all of us: thank you for playing, hunter. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.' };
function thankYouTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[TY.key] || hsOwned(pr, 'thanks')) return;
  sendMail(game, { ...TY_MAIL, gifts: { cards: [{ hl: 'thanks' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); thankYouTick(game); return r; }; }

;
// ==== js/tentfolk.js ====
'use strict';
// WALK-IN DOORS AND THE TENT FOLK: the giant trees and the camps out in the zones (tents, snow huts, ember huts) are walked into, like a town door, with no key to press.
// Someone lives in every camp. Each day they ask you to clear the monsters around it (the area it stands in and the areas either side) for 1 summon coin.
// pr.tents = { key: { day, region, have, state } }, state 0 not asked yet, 1 on the job, 2 paid.
const TENT = { pay: 1, need: 15, near: 90, reach: 1, hold: 120, marks: 2, banks: { '005:0': 'Tent', '041:1': 'Snow Hut', '272:4': 'Ember Hut' } };
// each camp has its own person: twelve walks of life and thirteen names give every camp a name no other camp has
const TENT_LOOKS = ['103', '105', '111', '112', '114', '118', '120', '121', '123', '124', '125', '126'], TENT_TRADES = ['Scout', 'Trapper', 'Camper', 'Ranger', 'Pilgrim', 'Forager', 'Tracker', 'Drifter', 'Hermit', 'Tanner', 'Sergeant', 'Prospector'], TENT_NAMES = ['Tam', 'Odd', 'Nell', 'Wyn', 'Ona', 'Rook', 'Bree', 'Sol', 'Lin', 'Vey', 'Holt', 'Dara', 'Finn'];
const TENT_ASKS = [
  a => `I have not slept in three nights. Everything in ${a} comes sniffing round this camp. Clear them out?`,
  a => `Monsters on every side of me. Thin out ${a} and the paths around it, and I can go out for water again.`,
  a => `I pitched here because it was quiet. ${a} is not quiet any more. See to it, would you?`,
  a => `They took my pack and my boots. Get rid of whatever is prowling ${a} before they come back for me.`,
];
const tentKey = o => `${o.x}:${o.bottom}`, tentHash = key => Math.abs(key.split(':').reduce((a, b) => (a * 31 + Math.round(+b) + WORLD_SEED) | 0, 11));
const tentArea = r => regionName(r).replace(/^.*· /, '').replace(/ \(.*$/, '');
// every door out in the wild, found once per world
function zoneDoors(w) {
  if (w._zoneDoors) return w._zoneDoors; const out = [], looks = TENT_LOOKS.filter(n => D.npcs[n]); let n = 0;
  for (const o of w.objects) {
    const camp = TENT.banks[`${o.bank}:${o.fi}`], tree = o.bank === '046' && (o.fi === 2 || o.fi === 3); if (!camp && !tree) continue;
    const r = objRec(o.bank, o.fi), R = regionAt(o.x), x = o.x + r[4] + r[2] / 2; if (camp && (!R || R.zone < 0)) continue;
    const key = tentKey(o); if (tree) { out.push({ o, x, y: o.bottom, tree: true, key: treeKey(o), label: `${treePerson(treeKey(o))[1]}'s Tree` }); continue; }
    const who = `${TENT_TRADES[n % TENT_TRADES.length]} ${TENT_NAMES[n % TENT_NAMES.length]}`; out.push({ o, x, y: o.bottom, key, camp, who, npc: looks[n % looks.length], label: `${who}'s ${camp}` }); n++;
  }
  return (w._zoneDoors = out);
}
const zoneDoorNear = (w, p) => zoneDoors(w).find(d => Math.abs(p.x - d.x) < 16 && p.y > d.y - 6 && p.y < d.y + 20) || null;
function tentState(pr, key, region) {
  const T = pr.tents || (pr.tents = {}), today = dayNo(); let S = T[key];
  if (!S || S.day !== today) { for (const k in T) if (T[k].day !== today) delete T[k]; S = T[key] = { day: today, region, have: 0, state: 0 }; }
  return S;
}
// inside a camp: one small room, not a house. Built once from the houses' own tiles and furniture (tileset 100): the back wall,
// a plank floor with a rug, the bed and a bench against the wall, a table, a plant, and the flap at the bottom
// each zone's camp folk have a few words of their own, and their own way of saying it is quiet again
const TENT_ZONE = {
  1: { asks: [a => `The lanterns in ${a} keep going out, and something moves between the trees when they do. Would you chase it off?`,
              a => `I came to ${a} to listen to the owls. Now all I hear is growling. Clear them away for me?`],
       quiet: 'The grove is hushed again. Listen: an owl. Come back tomorrow.' },
  2: { asks: [a => `Up here the wind carries every sound, and everything in ${a} sounds hungry. Thin them out?`,
              a => `I pitched my tent on the softest cloud in ${a}. The monsters found it soft too. Help me?`],
       quiet: 'Only the wind now. Come back tomorrow; the clouds drift, and so do they.' },
  3: { asks: [a => `My little fire is the only warm thing in ${a}, and the monsters know it. Drive them back?`,
              a => `The snow muffles everything in ${a}, so they creep right up to the flap. See them off?`],
       quiet: 'Just the snow falling now. Come back tomorrow, and bring something warm to drink.' },
  4: { asks: [a => `Water is precious out here, and the beasts of ${a} keep circling my water-skins. Drive them off?`,
              a => `I follow the cool night wind across ${a}. Lately the monsters follow me. Help a nomad?`],
       quiet: 'Quiet sands at last. Come back tomorrow, and sit in the shade a while.' },
};
const TENT_ROOM = { w: 11, h: 9, door: 5,
  objs: [[100, 51, 47, 72], [100, 44, 95, 46], [100, 45, 151, 58], [100, 53, 127, 92]],
  block: [[2, 2], [3, 2], [2, 3], [3, 3], [2, 4], [3, 4], [5, 2], [6, 2], [9, 2], [9, 3], [7, 4], [8, 4], [7, 5], [8, 5]] };
function tentMap() {
  if (MAPS.int_tent) return 'int_tent';
  const R = TENT_ROOM, W = R.w, H = R.h, n = W * H, ground = new Uint16Array(n), overlay = new Uint16Array(n), solid = new Uint8Array(n), reach = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, side = x === 0 || x === W - 1;
    let t = -1;
    if (!side && y === 0) t = x % 2 ? 8 : 9; else if (!side && y === 1) t = x % 2 ? 18 : 19;   // the wall: its top, then its face
    else if (!side && y < H - 1) t = y >= 3 && y <= 5 && x >= 3 && x <= 7 ? 23 : 24;   // planks, and the rug
    else if (y === H - 1 && x === R.door) t = 1;   // the way out
    ground[i] = t + 1; solid[i] = t < 0 || y < 2 ? 1 : 0;
  }
  for (const [x, y] of R.block) solid[y * W + x] = 1;
  for (let i = 0; i < n; i++) reach[i] = solid[i] ? 0 : 1;
  MAPS.int_tent = { name: 'int_tent', w: W, h: H, tileset: 100, ground, overlay, objA: [], objB: R.objs.map(o => o.slice()), solid, reach, spawn: [R.door * T + 8, (H - 2) * T + 8], entry: [R.door * T + 8, (H - 1) * T + 8], filler: 0 };
  return 'int_tent';
}
function tentEnter(game, w, d) {
  const out = findOpen(w, d.x, d.y + 22), R = regionIndexAt(d.x);
  enterHouse(game, { key: tentMap(), role: 'tent', npc: d.npc, label: d.who, tentKey: d.key, tentRegion: R, place: d.label, x: out.x, y: out.y - 16 });
}
// walk up into the door, as in town
function zoneDoorTick(game, w, dt, inp) {
  const d = zoneDoorNear(w, w.player); if (!d || inp.my >= 0) { w.zoneHold = 0; return false; }
  w.zoneHold = (w.zoneHold || 0) + dt; if (w.zoneHold <= TENT.hold) return false; w.zoneHold = 0;
  if (d.tree) return treeInteract(game, w, d.o);
  tentEnter(game, w, d); return true;
}
// talking to whoever lives there (world.js townInteract)
function tentTalk(game, w, a) {
  if (a.role !== 'tent' || !w.door) return false;
  const pr = game.profile, S = tentState(pr, w.door.tentKey, w.door.tentRegion), area = tentArea(S.region), r = tentHash(w.door.tentKey + ':' + dayNo());
  const Z = TENT_ZONE[(REGIONS[S.region] || {}).zone] || {}, asks = Z.asks ? TENT_ASKS.concat(Z.asks, Z.asks) : TENT_ASKS;   // (a camp's own zone colours its words: its lines come up twice as often as the plain ones)
  if (S.state === 2) { game.openDialog(a.label, Z.quiet || 'Quiet at last. Come back tomorrow, they never stay away for long.', null); return true; }
  if (S.state === 0) { S.state = 1; game.openDialog(a.label, `${asks[r % asks.length](area)} Defeat ${TENT.need} of them around here and I will give you a summon coin. It is all I have.`, null); game.save(); return true; }
  if (S.have < TENT.need) { game.openDialog(a.label, `I can still hear them out there. ${S.have} of ${TENT.need} so far.`, null); return true; }
  S.state = 2; pr.coins = (pr.coins || 0) + TENT.pay; game.openDialog(a.label, 'It has gone quiet out there. Thank you. Here, a summon coin, as promised.', null);
  game.toast(`★ +${TENT.pay} summon coin`, '#ffd23f'); game.save(); return true;
}
function tentEvent(game, type) {
  const T = game.profile.tents, w = game.world; if (!T || type !== 'kill' || !w || !w.overworld || w.interior) return; const at = regionIndexAt(w.player.x);
  for (const k in T) { const S = T[k]; if (S.state === 1 && S.day === dayNo() && S.have < TENT.need && Math.abs(at - S.region) <= TENT.reach) { S.have++; if (S.have >= TENT.need) game.toast('The camp is safe. Go back for your coin', '#8fffd0'); } }
}
function tentTracker(game, y) {
  const T = game.profile && game.profile.tents; if (!T) return y; const L = Object.values(T).filter(S => S.state === 1 && S.day === dayNo()).sort((a, b) => (b.have >= TENT.need) - (a.have >= TENT.need)).slice(0, TENT.marks);
  for (const S of L) { const ready = S.have >= TENT.need; text('◆ Clear the Camp', VW - 8, y, '#8fffd0', 7.5, 'right'); text(ready ? 'Go back to the camp for your coin' : `${tentArea(S.region)} and nearby (${S.have}/${TENT.need})`, VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22; }
  return y;
}
// the name over the door, and a mark while someone inside has a job for you
function drawZoneDoors(w, now) {
  const p = w.player, pr = GAME.profile, near = zoneDoorNear(w, p);
  for (const d of zoneDoors(w)) {
    const dist = Math.hypot(p.x - d.x, p.y - d.y); if (dist > TENT.near) continue; const y = d.y - 44 + Math.sin(now / 300 + d.x) * 1.5, tw = textW(d.label, 8) + 12;
    ctx.save(); ctx.globalAlpha = Math.min(1, (TENT.near - dist) / 40); ctx.fillStyle = 'rgba(20,12,6,0.8)'; ctx.fillRect(d.x - tw / 2, y - 7, tw, 13); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 0.8; ctx.strokeRect(d.x - tw / 2 + 0.5, y - 6.5, tw - 1, 12); text(d.label, d.x, y, '#ffe9a8', 8);
    if (d.camp) { const S = pr.tents && pr.tents[d.key], today = S && S.day === dayNo(); if (!today || S.state === 0 || (S.state === 1 && S.have >= TENT.need)) drawQuestMark(d.x, y - 16, now, !!today && S.state === 1); }
    if (d === near) text('▲ Enter', d.x, y + 14, `rgba(255,255,255,${0.6 + 0.4 * Math.sin(now / 200)})`, 7);
    ctx.restore();
  }
}

;
// ==== js/homelife.js ====
'use strict';
// HOME LIFE: what makes the house yours. THE BED: sleep to morning, healed, and leave Well Rested, stronger the more Comfort the house has. FURNITURE: the catalogue by
// the back wall sells interior pieces and Zenonia 2's grander objects (assets/home_art.png); Decorate mode lets you put them anywhere, and each adds Comfort (pr.home.decor,
// .stock). ROOMS: gold opens a Trophy Room (it lights up by itself as you play), a Workshop and a Cellar, through new doors in the back wall (pr.home.rooms). COMPANY: your
// animals nap by the hearth and your partner waits by the table when you come home, and Grandpa drops in every other day.
const HA = D.homeArt = window.HOME_ART;   // in D so the picture is preloaded
function drawHomeArt(key, x, y, s = 1, ground = false) { const r = HA.frames[key], im = img(HA.img); if (!r || !im || !im.complete) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x + r[4] * s), Math.round(y + (ground ? -r[3] / 2 * s : r[5] * s)), r[2] * s, r[3] * s); }
const artLoop = (code, n, ms, now) => `${code}:${Math.floor(now / ms) % n}`;
const artRow = (key, n = 1) => (x, y) => { const k = n > 1 ? `${key}:0` : key, r = HA.frames[k]; if (!r) return; const s = Math.min(1, 20 / r[2], 20 / r[3]), im = img(HA.img); if (!im || !im.complete) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
// id, name, gold, Comfort; b: a frame of the interior bank; art: a frame here (n: animated frames); flat: lies on the floor; need: [unlock test, what it asks]
const needZone = (i, name) => [pr => !!(pr.cleared || {})[i], `Beat the ${name} Guardian`];
const HOME_DECOR = [
  { id: 'flowers', name: 'Potted Flowers', b: 10, gold: 120, comfort: 1 }, { id: 'chair', name: 'Chair', b: 59, gold: 150, comfort: 1 }, { id: 'bush', name: 'Round Bush', art: '034:6', gold: 200, comfort: 2 }, { id: 'plant', name: 'Tall Plant', b: 45, gold: 200, comfort: 2 }, { id: 'barrel', name: 'Barrel', art: '040:2', gold: 200, comfort: 1 },
  { id: 'painting', name: 'Painting', b: 28, gold: 250, comfort: 2 }, { id: 'rug', name: 'Straw Mat', art: '006:5', gold: 300, comfort: 2, flat: true }, { id: 'lamp', name: 'Crystal Lamp', art: '034:0', gold: 350, comfort: 3 }, { id: 'pillar', name: 'Stone Pillar', art: '034:1', gold: 500, comfort: 3 }, { id: 'hbanner', name: 'Heraldic Banner', art: '034:7', gold: 400, comfort: 3 },
  { id: 'wrug', name: 'Woven Rug', b: 54, gold: 400, comfort: 3, flat: true }, { id: 'bench', name: 'Stone Bench', art: '034:4', gold: 450, comfort: 3 }, { id: 'books', name: 'Bookcase', b: 46, gold: 450, comfort: 3 }, { id: 'table', name: 'Table', b: 53, gold: 500, comfort: 3 }, { id: 'anvil', name: 'Anvil', art: '040:3', gold: 700, comfort: 4 },
  { id: 'banner', name: 'Crystal Banner', art: '038', n: 10, ms: 130, gold: 800, comfort: 5 }, { id: 'locker', name: 'Iron Lockers', art: '083:0', gold: 800, comfort: 4 }, { id: 'cauldron', name: 'Potion Cauldron', art: '020', n: 4, ms: 180, gold: 900, comfort: 5 }, { id: 'stand', name: 'Armour Stand', b: 3, gold: 900, comfort: 5 }, { id: 'fan', name: 'Great Fan', art: '071', n: 4, ms: 110, gold: 1000, comfort: 4 },
  { id: 'gbed', name: 'Guest Bed', b: 51, gold: 1200, comfort: 6 }, { id: 'stall1', name: 'Potion Stall', art: '040:0', gold: 1200, comfort: 6 }, { id: 'stall2', name: 'Harvest Stall', art: '040:1', gold: 1200, comfort: 6 }, { id: 'orb', name: 'Blue Orb', art: '035:1', gold: 1500, comfort: 8 }, { id: 'tank', name: 'Glowing Tank', art: '084', n: 4, ms: 170, gold: 2500, comfort: 8 },
  { id: 'pool', name: 'Crystal Pool', art: '032:1', gold: 3000, comfort: 12, flat: true, s: 0.7 }, { id: 'seat', name: 'Royal Seat', art: '039:0', gold: 3000, comfort: 12 }, { id: 'statue', name: 'Stone Statue', art: '037:0', gold: 4000, comfort: 14, need: needZone(0, 'Verdant') }, { id: 'fountain', name: 'Crystal Fountain', art: '032:2', gold: 6000, comfort: 20, need: needZone(1, 'Twilight') }, { id: 'throne', name: 'Red Throne', art: '039:1', gold: 8000, comfort: 25, need: needZone(2, 'Ember') }, { id: 'demon', name: 'Gold Demon Head', art: '061', n: 2, ms: 500, gold: 12000, comfort: 35, need: needZone(3, 'Frost') },
];
const decorOf = id => HOME_DECOR.find(d => d.id === id);
const decorKey = (d, now) => d.n ? artLoop(d.art, d.n, d.ms, now) : d.art;
const decorDraw = (d, x, y, now) => { if (d.art) drawHomeArt(decorKey(d, now), x, y, d.s || 1); else drawObjSprite(100, d.b, x, y); };
const decorRow = d => d.art ? artRow(d.art, d.n) : objRow('100', d.b);
const HOME_ROOMS = { trophy: { name: 'Trophy Room', gold: 3000, comfort: 10, floor: 33, door: ['060:0', 0.42], desc: 'Lights up by itself as you beat bosses' }, workshop: { name: 'Workshop', gold: 5000, comfort: 10, floor: 24, door: ['031:5', 0.8], desc: 'A bench at home for the Workshop' }, cellar: { name: 'Cellar', gold: 8000, comfort: 10, floor: 44, door: ['109:10', 0.42], desc: 'Ages something good for you every day' } };
const HL = { maxDecor: 24, restMs: 600000, rest0: 0.05, restPer: 0.002, restMax: 0.2, sleep: 2200, cellar: ['cheese', 'smokedmeat', 'smokedfish'] };
const homeBits = pr => { const H = homeOf(pr); H.decor = H.decor || []; H.stock = H.stock || {}; H.rooms = H.rooms || {}; return H; };
const homeComfort = pr => { const H = homeBits(pr); return H.decor.reduce((n, p) => n + (decorOf(p.id) ? decorOf(p.id).comfort : 0), 0) + Object.keys(H.rooms).reduce((n, k) => n + HOME_ROOMS[k].comfort, 0); };
const restPower = pr => Math.min(HL.restMax, HL.rest0 + homeComfort(pr) * HL.restPer);
function restStats(pr, st) { const R = pr.rested; if (!R || R.ms <= 0) return; st.atk = Math.round(st.atk * (1 + R.pow) * 10) / 10; st.hp = Math.round(st.hp * (1 + R.pow)); }
function restTick(game, dt) { const pr = game.profile, R = pr && pr.rested; if (!R) return; R.ms -= dt; if (R.ms <= 0) { pr.rested = null; game.toast('Well Rested wore off', '#c9c1a8'); game.refreshPlayer(); } }
function drawRestChip(game) { const pr = game.profile, R = pr && pr.rested, w = game.world; if (!R || !w || game.menu) return; ctx.fillStyle = 'rgba(30,20,13,0.86)'; rrect(ctx, 6, 98, 104, 12, 3); ctx.fill(); text(`☾ Well Rested +${Math.round(R.pow * 100)}% · ${Math.ceil(R.ms / 60000)} min`, 58, 104, '#c8d8ff', 6.5); }
// the bed: sleep until morning
function sleepMenu() { return { type: 'sleep', t: 0 }; }
function updateSleep(game, m, dt) {
  m.t += dt; const pr = game.profile;
  if (!m.done && m.t > HL.sleep / 2) { m.done = true; if (dayPhase(pr) > DAY.start) pr.day = (pr.day || 0) + 1; pr.clock = DAY.start * DAY.len; m.pow = restPower(pr); pr.rested = { ms: HL.restMs, pow: m.pow }; game.refreshPlayer(); const p = game.world.player; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; game.save(); }
  if (m.t >= HL.sleep) { game.closeMenu(); game.toast(`Good morning! Well Rested: +${Math.round(m.pow * 100)}% ATK and HP for 10 minutes`, '#c8d8ff'); }
}
function drawSleep(game, m, now) {
  const k = Math.min(1, Math.min(m.t, HL.sleep - m.t) / 500); ctx.fillStyle = `rgba(4,4,14,${k})`; ctx.fillRect(0, 0, VW, VH); if (k < 0.6) return; ctx.save(); ctx.globalAlpha = (k - 0.6) / 0.4;
  if (m.done) { goldTitle('GOOD MORNING', VW / 2, VH / 2 - 8, 16, now); petInk(`Comfort ${homeComfort(game.profile)} · Well Rested +${Math.round(m.pow * 100)}%`, VW / 2, VH / 2 + 14, '#c8d8ff', 9, 'center'); } else for (let i = 0; i < 3; i++) text('z', VW / 2 + i * 14 - 14, VH / 2 - i * 10 + Math.sin(now / 300 + i) * 3, '#c8d8ff', 10 + i * 4);
  ctx.restore();
}
// the rooms: small halls of their own. feats: what stands in each ({ kind: 'art', solid tile }), the showpieces of the Trophy Room ({ kind: 'trophy', i })
const TROPHY_ART = ['035:1', '037:0', '114:0', '061:0', '035:4', '039:1', '037:1', '114:3'];
function buildRoomMap(id, R) {
  const W = 16, H = 12, M = blankMap(W, H, 100, R.floor), cx = 8;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === cx - 1 || x === cx))) setTile(M, x, y, 40, 1); else if (y <= 2) setTile(M, x, y, 18, 1); else setTile(M, x, y, R.floor); }
  for (let y = 8; y <= 11; y++) for (const x of [cx - 1, cx]) setTile(M, x, y, 21);
  M.entry = [cx * WG_T, 10 * WG_T + 10]; M.feats = [];
  const art = (key, tx, ty, n, ms) => { M.feats.push({ kind: 'art', key, n, ms, tx, ty }); setSolid(M, tx, ty, 1); };
  if (id === 'trophy') { [[2, 4], [5, 4], [10, 4], [13, 4], [2, 7], [5, 7], [10, 7], [13, 7]].forEach(([tx, ty], i) => { M.feats.push({ kind: 'trophy', i, tx, ty }); setSolid(M, tx, ty, 1); }); M.feats.push({ kind: 'memorial', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); [3.5, 11.5].forEach(tx => M.feats.push({ kind: 'art', key: '038', n: 10, ms: 130, tx, ty: 2.9, wall: true })); }
  if (id === 'workshop') { M.feats.push({ kind: 'bench', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); art('071', 2, 3, 4, 110); art('071', 13, 3, 4, 110); art('084', 2, 7, 4, 170); art('084', 13, 7, 4, 170); art('083:0', 4, 3); art('083:0', 11, 3); art('040:3', 5, 7); }
  if (id === 'cellar') { M.feats.push({ kind: 'barrels', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); art('020', 3, 5, 4, 180); art('020', 12, 5, 4, 180); art('040:2', 2, 3); art('040:2', 13, 3); art('040:2', 2, 8); art('101:0', 5, 3); art('101:1', 10, 3); art('034:0', 13, 8); }
  floodReach(M, cx, 9); return M;
}
for (const k in HOME_ROOMS) WG_MAPS['home_room_' + k] = buildRoomMap(k, HOME_ROOMS[k]);
function enterRoom(game, id) {
  const home = game.world, p = home.player, key = 'home_room_' + id, M = MAPS[key], w = mapWorld(key); w.interior = true; w.peaceful = true; w.home = true; w.hall = true; w.doorRoom = id; w.name = HOME_ROOMS[id].name;
  const party = home.actors.filter(a => a === p || (a.ally && a.owner === p)); home.actors = home.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry; for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey }; placeHomeFeatures(w, M); game.hallFrom = home; game.world = w; game.toast(HOME_ROOMS[id].name, '#ffe9a8');
}
const featNear = o => { const p = GAME.world && GAME.world.player; return p && Math.hypot(p.x - o.x, p.y - o.y) < 26; };
// drawn here: anything of this file's; false leaves the feature to home.js
// The way down to the Relic Hall: an opening in the floor by the back wall, with stone steps going down and away, each one
// darker than the last until they sink into shadow; a wooden rim round it and a little railing post at each front corner.
function drawHallStairs(x, y) {
  const L = x - 16, T = y - 12, W = 32, H = 32, n = 6, sh = (H - 6) / n;
  ctx.fillStyle = '#4a2e1a'; ctx.fillRect(L - 2, T - 2, W + 4, H + 4);                       // the rim
  ctx.fillStyle = '#7a5232'; ctx.fillRect(L - 2, T - 2, W + 4, 2); ctx.fillRect(L - 2, T + H, W + 4, 2);
  ctx.fillStyle = '#0c0806'; ctx.fillRect(L, T, W, H);                                         // the dark well
  for (let i = 0; i < n; i++) {                                                                 // steps: the nearest at the front, lit; deeper ones further back, darker
    const k = i / (n - 1), sy = T + H - 3 - (i + 1) * sh, lit = 1 - k * 0.85;
    const c = (r, g, b) => `rgb(${Math.round(r * lit)},${Math.round(g * lit)},${Math.round(b * lit)})`;
    ctx.fillStyle = c(196, 170, 140); ctx.fillRect(L + 3 + i * 0.6, sy, W - 6 - i * 1.2, sh - 1.4);          // the tread
    ctx.fillStyle = c(232, 212, 184); ctx.fillRect(L + 3 + i * 0.6, sy + sh - 1.4, W - 6 - i * 1.2, 1);       // its front edge catches the light
  }
  const g = ctx.createLinearGradient(0, T, 0, T + H); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(L, T, W, H);                                                  // shadow deepening toward the back
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(L, T, 3, H); ctx.fillRect(L + W - 3, T, 3, H);       // the side walls of the well
  ctx.fillStyle = '#7a5232'; ctx.fillRect(L - 2, T + H - 9, 3, 11); ctx.fillRect(L + W - 1, T + H - 9, 3, 11);   // railing posts at the front corners
  ctx.fillStyle = '#b07c4a'; ctx.fillRect(L - 2, T + H - 9, 3, 1); ctx.fillRect(L + W - 1, T + H - 9, 3, 1);
}
function drawHomeRoomFeat(o, pr, now) {
  const x = o.x, y = o.y, hint = s => { if (featNear(o)) text(s, x, y - 44, '#ffffff', 7); };
  if (o.kind === 'chest') { drawObjSprite(3, 0, x, y + 3); hint('Enter: Storage'); return true; }
  if (o.kind === 'hall') { drawHallStairs(x, y); if (Math.hypot(GAME.world.player.x - x, GAME.world.player.y - (y + 12)) < 24) text('Enter: Down to the Relic Hall', x, y - 18, '#ffffff', 7); return true; }
  if (o.kind === 'bed') { if (featNear(o)) text('Enter: Sleep', x, y + 15, '#ffffff', 7); return true; }
  if (o.kind === 'catalog') { drawObjSprite(100, 38, x, y + 2); hint('Enter: Home Catalogue'); return true; }
  if (o.kind === 'roomdoor') { const R = HOME_ROOMS[o.room]; drawHomeArt(R.door[0], x, y + 4, R.door[1]); if (Math.hypot(GAME.world.player.x - x, GAME.world.player.y - (y + 12)) < 24) text(`Enter: ${R.name}`, x, y - 30, '#ffffff', 7); return true; }
  if (o.kind === 'art') { drawHomeArt(o.seq ? `${o.key}:${o.seq[Math.floor((now + o.tx * 90) / o.ms) % o.seq.length]}` : o.n ? artLoop(o.key, o.n, o.ms, now + o.tx * 90) : o.key, x, y + 2); return true; }   // (seq: play just these frames, in this order)
  if (o.kind === 'trophy') {
    const T = trophyList(pr)[o.i], k = TROPHY_ART[o.i]; ctx.fillStyle = '#48301e'; ctx.fillRect(x - 11, y - 2, 22, 5); ctx.fillStyle = '#d8a850'; ctx.fillRect(x - 11, y - 3, 22, 1.5); ctx.save(); if (!T.got) ctx.filter = 'brightness(0.18) saturate(0)'; drawHomeArt(k === '061:0' && T.got ? artLoop('061', 2, 500, now) : k, x, y - 2, 0.8); ctx.restore();
    if (T.got) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 18, 1, x, y - 18, 26); g.addColorStop(0, 'rgba(255,220,140,0.28)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 26, y - 44, 52, 52); ctx.restore(); }
    if (featNear(o)) text(T.got ? T.name : '???', x, y - 44, T.got ? '#ffe9a8' : '#9aa4b8', 7); return true;
  }
  if (o.kind === 'memorial') {
    const P = pr.partner; drawObjSprite(100, 53, x, y + 4); if (P && P.dead) { partnerPortrait(P, x, y - 8, 22, 26, true, now); if (featNear(o)) text(`In memory of ${P.name}`, x, y - 42, '#ff9a8a', 7); } else if (featNear(o)) text('Enter: Trophy Record', x, y - 42, '#ffffff', 7); return true;
  }
  if (o.kind === 'bench') { drawObjSprite(100, 53, x, y + 4); drawHomeArt('040:3', x - 8, y - 8, 0.7); hint('Enter: Workshop'); return true; }
  if (o.kind === 'barrels') { drawHomeArt('040:2', x - 12, y + 2); drawHomeArt('040:2', x + 12, y + 2); drawHomeArt('040:1', x, y + 4, 0.8); const ready = (homeBits(pr).cellarDay || 0) !== dayNo(); if (ready) drawQuestMark(x, y - 34, now); hint(ready ? 'Enter: Take what has aged' : 'Nothing ready today'); return true; }
  return false;
}
function trophyList(pr) {
  const c = pr.cleared || {}, stat = k => (pr.stats && pr.stats[k]) || 0, top = (pr.cards || []).reduce((b, q) => !b || (q.tier || 0) > (b.tier || 0) ? q : b, null), P = pr.partner, fish = pr.town ? Object.keys(pr.town.fish).length : 0, titles = Object.keys(pr.titles || {}).length, ic = i => ITEM2_BASE + i;
  return [...ZONES.map((Z, i) => ({ name: `${Z.name} Guardian`, sub: c[i] ? 'Defeated' : 'Still standing', got: !!c[i], icon: ic(1056) })),
    { name: 'Black Hole Boss', sub: `${stat('holeBosses')} defeated`, got: stat('holeBosses') > 0, icon: ic(1051) }, { name: 'Mini Bosses', sub: `${stat('miniBosses')} defeated`, got: stat('miniBosses') >= 10, icon: ic(1062) }, { name: 'Dojo Wins', sub: `${stat('dojoWins')} matches won`, got: stat('dojoWins') > 0, icon: ic(1083) }, { name: 'Titles Earned', sub: `${titles} of ${TITLE_LIST.length}`, got: titles >= 5, icon: ic(1058) },
    { name: 'Fish Book', sub: `${fish} of ${FISH.flat().length} pages`, got: fish > 0, icon: ic(1029) }, { name: 'Best Card', sub: top ? `Rank ${RANKS[top.tier]}` : 'None yet', got: !!top, icon: ic(1041) }, { name: 'Monsters Defeated', sub: `${stat('kills')}`, got: stat('kills') > 0, icon: ic(1035) },
    ...(P && P.dead ? [{ name: `In memory of ${P.name}`, sub: `Lv ${P.lv} · ${P.kills} kills · fell at ${P.fellAt}`, got: true, icon: ic(1050) }] : [])];
}
function trophyMenu() { return { type: 'trophies', cur: 0, scroll: 0 }; }
function updateTrophies(game, m) { const nav = panelNav(m, trophyList(game.profile).length, 0); if (nav.back) game.closeMenu(); }
function drawTrophies(game, m, now) { panelMenu(m, { title: 'TROPHY ROOM', rows: trophyList(game.profile).map(T => ({ icon: T.icon, name: T.name, sub: T.sub, right: T.got ? '✔' : '', rightCol: '#ffd23f', dim: !T.got })), keys: '↑↓ read · Esc close' }, now); }
function cellarTake(game) { const pr = game.profile, H = homeBits(pr); if (H.cellarDay === dayNo()) { game.toast('Nothing has finished aging today', '#c9c1a8'); return; } H.cellarDay = dayNo(); const id = pick(HL.cellar); addItem(pr, id, 1); game.toast(`The Cellar gave you ${ITEMS[id].name}`, '#ffd27a'); game.save(); }
function homeFeatAct(game, f) {
  if (f.kind === 'bed') game.openMenu(sleepMenu()); else if (f.kind === 'catalog') game.openMenu(decorMenu()); else if (f.kind === 'roomdoor') enterRoom(game, f.room); else if (f.kind === 'trophy' || f.kind === 'memorial') game.openMenu(trophyMenu()); else if (f.kind === 'bench') game.openMenu(craftMenu()); else if (f.kind === 'barrels') cellarTake(game); else if (f.kind === 'art') return true; else return false;
  return true;
}
const homeFeatShown = (pr, f) => f.kind !== 'roomdoor' || !!homeBits(pr).rooms[f.room];
function homeRefit(game) { const w = game.world; w.objects = w.objects.filter(o => !(w.homeFeats || []).includes(o) && !o.decor); placeHomeFeatures(w, w.map); placeDecor(w); }
// ---------------------------------------------------------------- the catalogue
const DECOR_TABS = ['BUY', 'PLACE', 'ROOMS'];
function decorMenu() { return { type: 'decor', tab: 0, cur: 0, scroll: 0 }; }
function decorRows(pr, m) {
  const H = homeBits(pr);
  if (m.tab === 0) return HOME_DECOR.map(d => { const locked = d.need && !d.need[0](pr); return { d, locked, draw: decorRow(d), name: d.name, sub: locked ? d.need[1] : `Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: locked ? 'LOCKED' : fmtG(d.gold), rightCol: locked ? '#9a917c' : (pr.gold || 0) >= d.gold ? '#ffd23f' : '#ff8a8a', dim: locked }; });
  if (m.tab === 1) return [{ move: true, icon: homeIcon(22), name: 'Move or take back furniture', sub: `${H.decor.length} of ${HL.maxDecor} pieces placed`, col: '#ffe9a8' }, ...HOME_DECOR.filter(d => H.stock[d.id]).map(d => ({ d, draw: decorRow(d), name: d.name, sub: 'Enter: put it somewhere', right: `×${H.stock[d.id]}`, rightCol: '#8fffb0' }))];
  return Object.entries(HOME_ROOMS).map(([id, R]) => ({ room: id, draw: artRow(R.door[0]), name: R.name, sub: `${R.desc} · Comfort +${R.comfort}`, right: H.rooms[id] ? 'BUILT' : fmtG(R.gold), rightCol: H.rooms[id] ? '#ffd23f' : (pr.gold || 0) >= R.gold ? '#8fffb0' : '#ff8a8a' }));
}
function updateDecor(game, m) {
  const pr = game.profile, H = homeBits(pr), rows = decorRows(pr, m), nav = panelNav(m, rows.length, DECOR_TABS.length), r = rows[m.cur]; if (nav.back) { game.closeMenu(); return; } if (!nav.ok || !r) return;
  if (m.tab === 0) { if (r.locked) { game.toast(r.d.need[1], '#c9c1a8'); return; } if ((pr.gold || 0) < r.d.gold) { game.toast('Not enough gold', '#ff8a8a'); return; } pr.gold -= r.d.gold; H.stock[r.d.id] = (H.stock[r.d.id] || 0) + 1; game.toast(`Bought ${r.d.name}: open PLACE to set it down`, '#ffd27a'); game.save(); return; }
  if (m.tab === 1) { if (!r.move && H.decor.length >= HL.maxDecor) { game.toast('The house is full: take something back first', '#ff8a8a'); return; } const p = game.world.player; game.menu = { type: 'decorplace', id: r.move ? null : r.d.id, tx: Math.floor(p.x / T), ty: Math.floor(p.y / T) - 1, back: m }; return; }
  if (H.rooms[r.room]) { game.toast('Already built', '#c9c1a8'); return; } const R = HOME_ROOMS[r.room]; if ((pr.gold || 0) < R.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
  pr.gold -= R.gold; H.rooms[r.room] = true; game.toast(`${R.name} built! A new door stands in the back wall`, '#ffd27a'); game.save(); homeRefit(game);
}
function drawDecor(game, m, now) { const pr = game.profile; panelMenu(m, { title: 'HOME CATALOGUE', tabs: DECOR_TABS, rows: decorRows(pr, m), gold: pr.gold || 0, empty: 'Nothing here yet: try the BUY tab', info: `Comfort ${homeComfort(pr)} · sleep here for Well Rested +${Math.round(restPower(pr) * 100)}%`, keys: '←→ tab · ↑↓ choose · Enter · Esc close' }, now); }
// ---------------------------------------------------------------- decorating: a ghost of the piece, moved tile by tile
function decorOk(w, id, tx, ty) {
  const M = w.map, H = homeBits(GAME.profile), d = decorOf(id); if (!M.entry || !M.reach) return false;   // (only a home has a door to keep open: anywhere else nothing fits)
  if (tx < 1 || ty < 3 || tx >= M.w - 1 || ty >= M.h - 1 || !M.reach[ty * M.w + tx] || (ty >= 11 && Math.abs(tx - 9.5) < 2.6)) return false;
  if (H.decor.some(p => p.tx === tx && p.ty === ty)) return false; if ((w.homeFeats || []).some(o => Math.abs(o.x - (tx * T + 8)) < 16 && Math.abs(o.y - (ty * T + 12)) < 18)) return false;
  if (d.flat) return true; const block = new Set(H.decor.filter(p => !decorOf(p.id).flat).map(p => p.tx + ',' + p.ty)); block.add(tx + ',' + ty);   // it may not wall anything off
  const [ex, ey] = M.entry, st = [[Math.floor(ex / T), Math.floor(ey / T)]], seen = new Set([st[0].join()]);
  while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b; if (a < 0 || b < 0 || a >= M.w || b >= M.h || seen.has(k) || block.has(k) || !M.reach[b * M.w + a]) continue; seen.add(k); st.push([a, b]); } }
  let open = 0; for (let i = 0; i < M.reach.length; i++) if (M.reach[i] && !block.has(`${i % M.w},${Math.floor(i / M.w)}`)) open++; return seen.size >= open;
}
function placeDecor(w) {
  const H = homeBits(GAME.profile); w.objects = w.objects.filter(o => !o.decor);
  for (const p of H.decor) { const d = decorOf(p.id); if (!d) continue; const x = p.tx * T + 8, y = p.ty * T + 14; w.objects.push({ decor: true, d, x, y, bottom: y, ground: !!d.flat, box: d.flat ? null : { x: x - 7, y: y - 6, w: 14, h: 6 }, draw: (o, now) => decorDraw(o.d, o.x, o.y, now) }); }
  w.objects.push({ decor: true, x: 0, y: 0, bottom: 1e6, box: null, draw: (o, now) => drawDecorGhost(w, now) });
}
function drawDecorGhost(w, now) { const m = GAME.menu; if (!m || m.type !== 'decorplace') return; const x = m.tx * T + 8, y = m.ty * T + 14, ok = m.id == null ? homeBits(GAME.profile).decor.some(p => p.tx === m.tx && p.ty === m.ty) : decorOk(w, m.id, m.tx, m.ty); ctx.save(); if (m.id != null) { ctx.globalAlpha = 0.7; decorDraw(decorOf(m.id), x, y, now); } ctx.globalAlpha = 0.9; ctx.strokeStyle = ok ? '#8fffb0' : '#ff7a6a'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 8, y - 14, 16, 16); ctx.restore(); }
function updateDecorPlace(game, m) {
  const k = navInput(), w = game.world, pr = game.profile, H = homeBits(pr); if (k.l) m.tx--; if (k.r) m.tx++; if (k.u) m.ty--; if (k.d) m.ty++; m.tx = clamp(m.tx, 1, w.map.w - 2); m.ty = clamp(m.ty, 3, w.map.h - 2);
  if (k.back) { game.menu = m.back; return; }
  const at = H.decor.findIndex(p => p.tx === m.tx && p.ty === m.ty), lift = () => { const [p] = H.decor.splice(at, 1); H.stock[p.id] = (H.stock[p.id] || 0) + 1; placeDecor(w); game.save(); return p; };
  if (hit('KeyX') && at >= 0) { const p = lift(); game.toast(`${decorOf(p.id).name} taken back`, '#c9c1a8'); return; }
  if (!k.ok) return; if (m.id == null) { if (at >= 0) m.id = lift().id; return; }
  if (!decorOk(w, m.id, m.tx, m.ty)) { game.toast('It will not fit there', '#ff8a8a'); return; } H.decor.push({ id: m.id, tx: m.tx, ty: m.ty }); H.stock[m.id]--; const name = decorOf(m.id).name; if (H.stock[m.id] <= 0) { delete H.stock[m.id]; game.menu = m.back; } placeDecor(w); game.save(); game.toast(`${name} placed · Comfort ${homeComfort(pr)}`, '#8fffb0');
}
function drawDecorPlace(game, m, now) { const N = m.id == null ? 'Pick up a piece' : `Placing: ${decorOf(m.id).name}`; ctx.fillStyle = 'rgba(28,18,12,0.9)'; rrect(ctx, VW / 2 - 130, VH - 62, 260, 30, 5); ctx.fill(); ctx.strokeStyle = goldFrameGrad(VH - 62, 30); ctx.lineWidth = 1; rrect(ctx, VW / 2 - 129.5, VH - 61.5, 259, 29, 5); ctx.stroke(); petInk(N, VW / 2, VH - 53, '#ffe9a8', 9, 'center'); petInk('Arrows: move · Enter: place or pick up · X: take back · Esc: done', VW / 2, VH - 41, '#c8d0e0', 7.5, 'center', false); }
// ---------------------------------------------------------------- company
// what Grandpa talks about at the table, a new subject each time you speak to him: the rent, the farm, the homes nobody wants, your Layer
const GRANDPA_TALK = [
  pr => { const R = pr.rent || {}, left = R.due != null ? R.due - (pr.day || 0) : null; return R.owned ? 'No more rent! That deed on the shelf is the best thing this house has seen in years.' : R.owed ? `The landlord wants his ${fmtG(RENT.gold)} and his men are out looking for you. Pay him at the bridge before they find you.` : left != null ? `Rent falls due in ${Math.max(0, left)} day${left === 1 ? '' : 's'}: ${fmtG(RENT.gold)}. That landlord has never once been late, and neither should you.` : `The landlord will want ${fmtG(RENT.gold)} a month for this place. Start saving now, while you still can.`; },
  pr => { const F = farmer(pr), up = (pr.farm || []).filter(P => P && P.crop).length; return up ? `${up} plot${up === 1 ? '' : 's'} in the ground. Keep them watered: a dry plot grows at a quarter of the pace. Farm Level ${F.lv} already, is it?` : 'That field will not plant itself. Till it, sow it, water it. The Farm Board will tell you what folk are after.'; },
  pr => { const O = OUTPOSTS.find(T => !ownsTownHome(pr, T.i)); return O ? `There is a house going begging in ${O.name}. Nobody wants it, so it is only ${fmtG(O.price)}. A bed out on the road is worth more than you think.` : 'A house in every town. Your grandmother would have called that showing off. She would also have been proud.'; },
  () => 'Your Layer is the strongest thing you own, and you use it like it might break. Press V when it is ready. The more you use it, the more it teaches you.',
];
function homeCompany(game, w, party) {
  const pr = game.profile, p = w.player; for (const a of party) { if (a === p || !a.pet) continue; if (a.heroPartner) { a.x = 12 * T; a.y = 10 * T + 8; } else { a.x = 3 * T + rand(14, 40); a.y = 8 * T + rand(10, 26); } a.dir = 2; }
  if (pr.grandpa && dayNo() % 2 === 0 && D.npcs[GRANDPA.npc]) { const a = baseActor('npc', 2, 7 * T + 8, 10 * T + 8); Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, home: { x: a.x, y: a.y }, ai: { t: 0, still: true } }); w.actors.push(a); }
}
function grandpaVisit(game) {
  const pr = game.profile, H = homeBits(pr), line = GRANDPA_TALK[(H.chat = (H.chat || 0) + 1) % GRANDPA_TALK.length](pr); game.openDialog('Grandpa', line, null);
  if (H.gift !== dayNo()) { H.gift = dayNo(); const g = 150 + (pr.lv || 1) * 25; pr.gold = (pr.gold || 0) + g; game.toast(`Grandpa slipped you ${g} G`, '#ffd27a'); } game.save();
}
function partnerChat(game, a) {
  const P = partnerOf(game.profile), f = a.hp / a.maxHp, L = f < 0.5 ? 'I can keep going. Just give me a minute.' : P.kills < 10 ? 'Stay close out there. I mean to see this through with you.' : P.kills < 100 ? `${P.kills} down. We are getting good at this.` : `${P.kills} so far. I am glad it was you I went with.`;
  game.openDialog(P.name, L, null);
}

;
// ==== js/gamelog.js ====
'use strict';
// THE LOG: what just happened. Every message the game shows lands here, along with cards, coins and level-ups: a short feed at the
// bottom right, above the item belt, fades after a few seconds, and X opens the full history, sorted into loot, farm and fights. Kept with the save
// (pr.glog, newest first). The same message within a few seconds counts up instead of repeating.
const GLOG = { max: 80, show: 6, life: 8000, fade: 900, merge: 4000, right: VW - 6, bottom: VH - 76, rowH: 11, tabs: ['ALL', 'LOOT', 'FARM', 'FIGHTS', 'HOST CODE'], pill: { x: 6, y: VH - 142, w: 74, h: 14 }, col: '#c8d8a0',
  kinds: [/\b(found|gear!|relic|card|coin|sold|bought|made|forged|salvaged|equipped|treasure|hoard|potion)\b/i, /\b(harvest\w*|planted|fertilizer|ripe|crop\w*|egg|milk|wool|truffle|fed|collected|butcher|farm|tilled|gathered|mined|caught)\b/i, /\b(level|black hole|boss|defeated|falls?|horde|guardian|starving|alpha|rift|mini boss|elite|died)\b/i] };
const logOf = pr => pr.glog || (pr.glog = []);
function logAdd(game, str, col = '#e8e2cf', icon = null) {
  const pr = game.profile; if (!pr || game.scene === 'arena') return null;
  const L = logOf(pr), top = L[0], now = Date.now();
  if (top && top.s === str && now - top.t < GLOG.merge) { top.n++; top.t = now; return top; }
  const e = { s: str, c: col, i: icon, n: 1, t: now, d: pr.day || 1 }; L.unshift(e); if (L.length > GLOG.max) L.length = GLOG.max; return e;
}
const logIcon = (game, icon) => { const e = logOf(game.profile)[0]; if (e) e.i = icon; };
function drawLogFeed(game, now) {
  const pr = game.profile, w = game.world; if (!pr || !w || game.menu || !pr.glog) return;
  const t = Date.now(), up = new Set((game.toasts || []).map(q => q.str)), L = pr.glog.slice(0, GLOG.show).filter(e => t - e.t < GLOG.life && !up.has(e.s));   // (a message still showing up top waits: never the same words twice on screen)
  L.forEach((e, i) => {
    // (on a phone the corner is under ATTACK, LAYER and the spells: the feed moves in, to the left of the buttons, 2026-11-20)
    const ph = typeof TOUCH !== 'undefined' && TOUCH.on, gR = ph ? 430 : GLOG.right, gB = ph ? 250 : GLOG.bottom;
    const y = gB - i * GLOG.rowH, left = GLOG.life - (t - e.t), label = e.s.length > 54 ? `${e.s.slice(0, 52)}…` : e.s, str = e.n > 1 ? `${label}  ×${e.n}` : label, tw = textW(str, 7) + (e.i != null ? 14 : 6), x = gR - tw;
    ctx.save(); ctx.globalAlpha = Math.min(1, left / GLOG.fade);
    ctx.fillStyle = 'rgba(46,28,18,0.6)'; rrect(ctx, x, y - 5, tw, 10, 5); ctx.fill();   // (warm cocoa, like the message pills)
    if (e.i != null) iconCentered('items', e.i, x + 6, y, 8);
    text(str, x + (e.i != null ? 12 : 3), y + 0.3, e.c, 7, 'left'); ctx.restore();
  });
}
function drawLogPill(game, now) {
  const P = GLOG.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, GLOG.col, 'X: Log', '#eef4d8');   // (hud.js)
}
function logMenu() { return { type: 'glog', tab: 0, cur: 0, scroll: 0 }; }
function logRows(game, m) {
  if (m.tab === 4) return netLogRows(game, m);   // (the online co-op room: net.js)
  const list = logOf(game.profile).filter(e => !m.tab || GLOG.kinds[m.tab - 1].test(e.s));
  return list.map(e => ({ icon: e.i, name: e.s.length > 74 ? `${e.s.slice(0, 72)}…` : e.s, col: e.c, sub: `Day ${e.d}`, right: e.n > 1 ? `×${e.n}` : '', rightCol: '#ffe9a8' }));
}
function updateLog(game, m) { const nav = panelNav(m, logRows(game, m).length, GLOG.tabs.length); if (nav.back || hit('KeyX')) game.closeMenu(); }
function drawLog(game, m, now) { panelMenu(m, { title: 'LOG', tabs: GLOG.tabs, rows: logRows(game, m), empty: 'Nothing here yet.', keys: '←→ tab · ↑↓ scroll · X or Esc close' }, now); }
// the buffs on you right now: what, how strong, seconds left, and a bar running down, under the status panel
const BUFF_CHIP = { x: 6, y: 78, w: 104, h: 11, gap: 2, warn: 3000 };
function drawBuffChips(game) {
  const w = game.world, p = w && w.player; if (!p || !p.sup || !p.sup.length || game.menu) return;
  const B = BUFF_CHIP, L = p.sup.slice().sort((a, b) => a.t - b.t), P = partnerOf(game.profile), top = game.profile.rested ? 112 : P && !P.dead ? 98 : B.y;   // (below the partner card and Well Rested)
  L.forEach((b, i) => {
    const y = top + i * (B.h + B.gap), k = Math.max(0, b.t / b.max), low = b.t < B.warn, a = low ? 0.6 + 0.4 * Math.sin(performance.now() / 90) : 1;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,13,8,0.8)'; rrect(ctx, B.x, y, B.w, B.h, 3); ctx.fill();
    ctx.fillStyle = hexA(b.col, 0.5); rrect(ctx, B.x, y, Math.max(3, B.w * k), B.h, 3); ctx.fill();
    ctx.strokeStyle = b.col; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke();
    text(`${b.label} ${b.stat}`, B.x + 4, y + B.h / 2 + 0.3, '#ffffff', 6.5, 'left'); text(`${Math.ceil(b.t / 1000)}s`, B.x + B.w - 4, y + B.h / 2 + 0.3, low ? '#ffd27a' : '#ffffff', 6.5, 'right');
    ctx.restore();
  });
}

;
// ==== js/skillforms.js ====
'use strict';
// SKILL FORMS: every card fires its skill its own way. A skill type (bolt, nova, rain…) has several FORMS, each with its own pattern and its
// own words, and a MOD that trades power, reach, cost and cooldown. Each card is dealt a form and mod no other card of its type has, on
// top of its twist and its accent (defs.js). Support, Chef, Ki and OmegaKingX cards work their own way and take none.
const SKILL_MODS = [
  { pow: 1.3, cd: 1.25, text: 'Heavy: 30% more power, 25% longer cooldown.' }, { pow: 0.85, cd: 0.7, text: 'Quick: 30% shorter cooldown, 15% less power.' },
  { pow: 0.9, mp: 0.6, text: 'Thrifty: 40% less MP, 10% less power.' }, { pow: 1.3, mp: 1.5, text: 'Greedy: 30% more power, 50% more MP.' },
  { pow: 0.9, rad: 1.35, text: 'Broad: 35% wider, 10% less power.' }, { pow: 1.2, rad: 0.8, text: 'Sharp: 20% more power, 20% narrower.' },
  { cd: 0.9, mp: 0.9, text: 'Steady: 10% cheaper and quicker to ready.' }, { pow: 1.15, cd: 1.1, text: 'Wild: 15% more power, 10% longer cooldown.' },
];
// C: everything a form needs: world, the caster, the spell, the target spot, the angle to it, and the helpers below (castForm)
const SKILL_FORMS = {
  bolt: {
    lance: { text: 'Drives one fast lance through everything in line, 30% stronger.', cast: C => C.shot(C.ang, 1.3, { spd: 340, r: 10 }) },
    fan: { text: 'Sprays five shots in a wide fan.', cast: C => { for (let k = -2; k <= 2; k++) C.shot(C.ang + k * 0.3, 0.5); } },
    twin: { text: 'Fires two shots side by side.', cast: C => { C.shot(C.ang - 0.13, 0.65); C.shot(C.ang + 0.13, 0.65); } },
    ring: { text: 'Bursts eight shots out in every direction.', cast: C => { for (let k = 0; k < 8; k++) C.shot(k / 8 * Math.PI * 2, 0.4, { life: 650 }); } },
    seeker: { text: 'Looses three slow seekers that curve into your foes.', cast: C => { for (let k = 0; k < 3; k++) C.shot(C.ang + (k - 1) * 0.7, 0.45, { spd: 150, life: 1700, homing: true, delay: k * 90, pierce: false }); } },
    boomerang: { text: 'Throws a shot that flies out and comes back, hitting on both passes.', cast: C => C.shot(C.ang, 0.7, { spd: 260, life: 1100, back: 560 }) },
    bomb: { text: 'Lobs a slow shot that bursts where it lands.', cast: C => C.shot(C.ang, 0.65, { spd: 165, life: 620, pierce: false, boom: C.sp.radius + 8 }) },
    volley: { text: 'Fires four quick shots, one after another.', cast: C => { for (let k = 0; k < 4; k++) C.shot(C.ang, 0.4, { delay: k * 95, spd: 280 }); } },
  },
  nova: {
    pulse: { text: 'Pulses twice around you.', cast: C => { C.hitAt(C.a.x, C.a.y, C.R + 12, 0, 0.65, 190); C.hitAt(C.a.x, C.a.y, C.R + 12, 420, 0.65, 0); } },
    wide: { text: 'A huge ring that hits softer.', cast: C => C.hitAt(C.a.x, C.a.y, C.R * 1.6, 0, 0.7, 150) },
    tight: { text: 'A tight blast right beside you, 40% stronger.', cast: C => C.hitAt(C.a.x, C.a.y, C.R * 0.8, 0, 1.4, 240) },
    pull: { text: 'Drags nearby foes in, then blasts them.', cast: C => { C.drag(C.a.x, C.a.y, C.R * 2); C.hitAt(C.a.x, C.a.y, C.R + 6, 260, 1, 190); } },
    ripple: { text: 'Three rings ripple outward from you.', cast: C => { for (let k = 1; k <= 3; k++) C.hitAt(C.a.x, C.a.y, C.R * (0.45 + k * 0.4), (k - 1) * 200, 0.45, 0); } },
    cross: { text: 'Blasts out along four arms.', cast: C => { for (const [dx, dy] of DV) for (let k = 1; k <= 3; k++) C.hitAt(C.a.x + dx * k * 26, C.a.y + dy * k * 20, 22, k * 70, 0.5, 120); } },
    slam: { text: 'Hurls everyone around you far away.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 12, 0, 0.9, 300, { push: 220 }) },
    gather: { text: 'Gathers for a moment, then bursts at nearly double strength.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 14, 700, 1.8, 240) },
  },
  pillar: {
    single: { text: 'Drops one heavy column on your target.', cast: C => C.hitAt(C.tp.x, C.tp.y, C.R, 80, 1.2, 260) },
    triple: { text: 'Three columns in a row through your target.', cast: C => { for (let k = -1; k <= 1; k++) C.hitAt(C.tp.x + Math.cos(C.ang) * k * 36, C.tp.y + Math.sin(C.ang) * k * 26, C.R * 0.7, 60 + (k + 1) * 110, 0.45, 200); } },
    cage: { text: 'Four columns close in around your target.', cast: C => { for (const [dx, dy] of DV) C.hitAt(C.tp.x + dx * 32, C.tp.y + dy * 24, C.R * 0.65, 100, 0.32, 120); C.drag(C.tp.x, C.tp.y, 60); } },
    walk: { text: 'Columns walk from you to your target.', cast: C => { for (let k = 1; k <= 4; k++) C.hitAt(C.a.x + (C.tp.x - C.a.x) * k / 4, C.a.y + (C.tp.y - C.a.y) * k / 4, C.R * 0.65, k * 120, 0.4, 150); } },
    late: { text: 'A long warning, then a column at nearly double power.', cast: C => { C.mark(C.tp.x, C.tp.y, C.R, 700); C.hitAt(C.tp.x, C.tp.y, C.R + 4, 700, 1.9, 300); } },
    pair: { text: 'Strikes your target and the ground behind it.', cast: C => { C.hitAt(C.tp.x, C.tp.y, C.R * 0.8, 60, 0.7, 220); C.hitAt(C.tp.x + Math.cos(C.ang) * 44, C.tp.y + Math.sin(C.ang) * 32, C.R * 0.8, 260, 0.7, 220); } },
    self: { text: 'Calls a column down on yourself, hitting all around you.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 8, 120, 1.15, 260) },
    sweep: { text: 'Columns sweep sideways across your target.', cast: C => { for (let k = -1; k <= 1; k++) C.hitAt(C.tp.x - Math.sin(C.ang) * k * 40, C.tp.y + Math.cos(C.ang) * k * 30, C.R * 0.7, 60 + (k + 1) * 130, 0.5, 180); } },
  },
  rain: {
    scatter: { text: 'Strikes fall at random around your target.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.tp.x + rand(-34, 34), C.tp.y + rand(-22, 22), 26, 120 + k * 170, 0.8, k ? 0 : 220); } },
    file: { text: 'Strikes fall in a line out to your target and past it.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.a.x + Math.cos(C.ang) * (34 + k * 30), C.a.y + Math.sin(C.ang) * (26 + k * 22), 26, 80 + k * 110, 0.8, 0); } },
    halo: { text: 'Strikes fall in a ring around your target.', cast: C => { for (let k = 0; k < C.n; k++) { const q = k / C.n * Math.PI * 2; C.hitAt(C.tp.x + Math.cos(q) * 24, C.tp.y + Math.sin(q) * 17, 26, 100 + k * 100, 0.45, 0); } } },
    cluster: { text: 'Every strike lands on one spot.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.tp.x, C.tp.y, 28, 120 + k * 150, 0.45, 0); } },
    onward: { text: 'Strikes march out ahead of you.', cast: C => { for (let k = 0; k < C.n; k++) { const q = C.ahead(30 + k * 26); C.hitAt(q.x, q.y, 28, 70 + k * 120, 0.55, 120); } } },
    canopy: { text: 'Strikes fall all around you.', cast: C => { for (let k = 0; k < C.n; k++) { const q = k / C.n * Math.PI * 2; C.hitAt(C.a.x + Math.cos(q) * 44, C.a.y + Math.sin(q) * 30, 26, 100 + k * 120, 0.8, 0); } } },
    hunt: { text: 'A strike finds each foe nearby.', cast: C => { const L = enemiesOf(C.world, C.a).filter(o => !o.dead && Math.hypot(o.x - C.a.x, o.y - C.a.y) < 190).slice(0, C.n + 1); (L.length ? L : [C.tp]).forEach((o, k) => C.hitAt(o.x, o.y, 24, 120 + k * 120, 0.9, 0)); } },
    storm: { text: 'A long storm of weak strikes.', cast: C => { for (let k = 0; k < C.n + 4; k++) C.hitAt(C.tp.x + rand(-50, 50), C.tp.y + rand(-34, 34), 24, 100 + k * 130, 0.45, 0); } },
  },
  dash: {
    charge: { text: 'Charges straight through your foes.', cast: C => C.dash(260, 360, 1) },
    double: { text: 'Dashes twice in quick succession.', cast: C => { C.dash(170, 340, 0.6); C.later(290, () => C.dash(170, 340, 0.6)); } },
    blink: { text: 'Vanishes and reappears behind your target with a blast.', cast: C => C.blink() },
    trail: { text: 'Charges and leaves a trail that keeps hitting.', cast: C => { C.dash(260, 340, 0.7); for (let k = 1; k <= 4; k++) { const q = C.ahead(k * 22); C.hitAt(q.x, q.y, 22, 320 + k * 60, 0.3, 0); } } },
    spin: { text: 'Charges in and ends with a spinning blast.', cast: C => { C.dash(220, 320, 0.6); C.later(240, () => C.hitAt(C.a.x, C.a.y, C.R + 8, 0, 0.8, 220)); } },
    retreat: { text: 'Leaps back and blasts the spot you left.', cast: C => { C.hitAt(C.a.x, C.a.y, C.R + 6, 180, 1, 200); C.dash(200, 330, 0, true); } },
    pierce: { text: 'A short, savage thrust, 40% stronger.', cast: C => C.dash(150, 420, 1.4) },
    ram: { text: 'Rams forward, shoving foes far back.', cast: C => C.dash(280, 330, 0.8, false, { push: 220, launch: 120 }) },
  },
  beam: {
    line: { text: 'Fires a straight beam.', cast: C => C.beam(170, 38, C.a.dir, 300, 1) },
    broad: { text: 'A short beam as wide as a wall.', cast: C => C.beam(110, 76, C.a.dir, 260, 0.95) },
    needle: { text: 'A long thin needle of a beam, 30% stronger.', cast: C => C.beam(250, 20, C.a.dir, 280, 1.3) },
    twin: { text: 'Fires two beams side by side.', cast: C => { C.beam(170, 26, C.a.dir, 260, 0.65, -22); C.beam(170, 26, C.a.dir, 340, 0.65, 22); } },
    cross: { text: 'Beams fire in all four directions.', cast: C => { for (let d = 0; d < 4; d++) C.beam(150, 34, d, 280, 0.6); } },
    charged: { text: 'Charges up, then fires at nearly double strength.', cast: C => { C.mark(C.ahead(80).x, C.ahead(80).y, 40, 620); C.beam(190, 44, C.a.dir, 640, 1.8); } },
    pulsing: { text: 'The beam pulses three times.', cast: C => { for (let k = 0; k < 3; k++) C.beam(170, 36, C.a.dir, 220 + k * 200, 0.45); } },
    trident: { text: 'Fires ahead and out to both sides.', cast: C => { const d = C.a.dir; for (const q of [d, (d + 1) % 4, (d + 3) % 4]) C.beam(140, 32, q, 280, 0.6); } },
  },
  quake: {
    crack: { text: 'A crack runs out ahead of you.', cast: C => { for (let k = 1; k <= 4; k++) { const q = C.ahead(k * 26); C.hitAt(q.x, q.y, 20, k * 90 + 90, 1, 250); } } },
    rift: { text: 'A long rift tears far ahead, weaker the whole way.', cast: C => { for (let k = 1; k <= 7; k++) { const q = C.ahead(k * 26); C.hitAt(q.x, q.y, 18, k * 70 + 60, 0.6, 180); } } },
    fan: { text: 'Three cracks fan out from you.', cast: C => { for (const s of [-0.5, 0, 0.5]) for (let k = 1; k <= 3; k++) { const q = C.ang0 + s; C.hitAt(C.a.x + Math.cos(q) * k * 30, C.a.y + Math.sin(q) * k * 24, 20, k * 90, 0.55, 200); } } },
    shock: { text: 'A shockwave spreads in a circle.', cast: C => { for (let k = 1; k <= 3; k++) for (let j = 0; j < 6 + k * 2; j++) { const q = j / (6 + k * 2) * Math.PI * 2; C.quiet(C.a.x + Math.cos(q) * k * 30, C.a.y + Math.sin(q) * k * 22, 20, k * 130, 0.35, 150); } } },
    both: { text: 'Cracks run ahead of you and behind you.', cast: C => { for (let k = 1; k <= 3; k++) for (const s of [1, -1]) { const q = C.ahead(s * k * 28); C.hitAt(q.x, q.y, 20, k * 90 + 80, 0.7, 220); } } },
    rows: { text: 'Two cracks run side by side.', cast: C => { const [dx, dy] = DV[C.a.dir]; for (let k = 1; k <= 4; k++) for (const s of [-13, 13]) { const q = C.ahead(k * 26); C.hitAt(q.x - dy * s, q.y + dx * s, 20, k * 90 + 80, 0.35, 220); } } },
    stomp: { text: 'One great stomp a little way ahead, 50% stronger.', cast: C => { const q = C.ahead(44); C.hitAt(q.x, q.y, C.R + 6, 240, 1.5, 300); } },
    zigzag: { text: 'A crack zigzags forward.', cast: C => { const [dx, dy] = DV[C.a.dir]; for (let k = 1; k <= 6; k++) { const q = C.ahead(k * 24), s = k % 2 ? 12 : -12; C.hitAt(q.x - dy * s, q.y + dx * s, 20, k * 80 + 60, 0.65, 200); } } },
  },
  summon: {
    strike: { text: 'Calls the card\'s creature down on your target.', cast: C => { C.call(C.tp.x - DV[C.a.dir][0] * 26, C.tp.y - DV[C.a.dir][1] * 26); C.hitAt(C.tp.x, C.tp.y, C.R + 6, 420, 1, 270); } },
    twin: { text: 'Calls it to both sides of your target.', cast: C => { C.call(C.tp.x - 30, C.tp.y); C.call(C.tp.x + 30, C.tp.y); C.hitAt(C.tp.x, C.tp.y, C.R + 2, 420, 0.65, 200); C.hitAt(C.tp.x, C.tp.y, C.R + 2, 640, 0.65, 200); } },
    ambush: { text: 'It strikes from behind your target, 25% stronger.', cast: C => { C.call(C.tp.x + Math.cos(C.ang) * 30, C.tp.y + Math.sin(C.ang) * 22); C.hitAt(C.tp.x, C.tp.y, C.R, 380, 1.25, 260); } },
    guard: { text: 'It appears beside you and strikes all around you.', cast: C => { C.call(C.a.x + 24, C.a.y); C.hitAt(C.a.x, C.a.y, C.R + 16, 340, 0.9, 220); } },
    stomp: { text: 'It lands hard, late and wide.', cast: C => { C.call(C.tp.x, C.tp.y - 8); C.hitAt(C.tp.x, C.tp.y, C.R * 1.5, 620, 1.1, 300); } },
    flurry: { text: 'It strikes three times in a row.', cast: C => { C.call(C.tp.x - 24, C.tp.y); for (let k = 0; k < 3; k++) C.hitAt(C.tp.x, C.tp.y, C.R, 320 + k * 220, 0.45, 150); } },
  },
};
{  // deal them: no two cards of a type share a form and a mod
  const byArch = {};
  for (const id of Object.keys(SPECIES).sort()) { const S = SPECIES[id], s = S.spell; if (!s || S.ki || S.support || S.chef || id === 'omega' || s.sx || !SKILL_FORMS[s.a]) continue; (byArch[s.a] = byArch[s.a] || []).push(s); }
  for (const [arch, list] of Object.entries(byArch)) { const F = Object.keys(SKILL_FORMS[arch]), n = F.length, m = SKILL_MODS.length; list.forEach((s, i) => { s.form = F[i % n]; s.mod = (i + Math.floor(i / n)) % m; }); }
}
const skillText = s => `${SKILL_FORMS[s.arch || s.a][s.form].text} ${SKILL_MODS[s.mod].text}`;
function castForm(world, a, sp, tp, base, opts, filter, FXA, ahead) {
  const F = SKILL_FORMS[sp.arch][sp.form], R = sp.radius, ang = Math.atan2(tp.y - a.y, tp.x - a.x) || 0, el = sp.el;
  const fxOf = (x, y, r, dl) => world.fx.push(FXA(fxDir(sp.fx, 2), x, y, clamp(r / 30, 0.6, 1.5), { delay: dl, filter }));
  const strikeAt = (x, y, r, dl, f, launch, o) => strike(world, a, x, y, r, dl + 160, opts(Object.assign({ base: base * f, launch }, o)));
  const C = { world, a, sp, tp, ang, ang0: Math.atan2(DV[a.dir][1], DV[a.dir][0]), R, ahead, n: sp.count,
    hitAt: (x, y, r, dl, f, launch, o) => { fxOf(x, y, r, dl); ring(world, x, y, r, el); strikeAt(x, y, r, dl, f, launch, o); },
    quiet: (x, y, r, dl, f, launch) => { if (Math.random() < 0.4) fxOf(x, y, r, dl); strikeAt(x, y, r, dl, f, launch); },
    still: (x, y, r, dl, f) => strikeAt(x, y, r, dl, f, 0, { push: 0, pop: 0 }),   // a hit with no effect and no knock-back: the lasting New Arcana (arcana2.js)
    mark: (x, y, r, t) => { for (let k = 0; k < 3; k++) world.rings.push({ x, y, r: r * (1 - k * 0.2), t: -k * t / 3, col: ELEMENTS[el].col }); },
    later: (t, fn) => world.timers.push({ t, fn }),
    drag: (x, y, r) => { for (const o of enemiesOf(world, a)) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d < r && d > 4 && !o.boss) { o.vx = dx / d * 260; o.vy = dy / d * 260; } } },
    shot: (q, f = 1, o = {}) => {
      const fire = () => world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(q) * 10, y: a.y, z: 14, vx: Math.cos(q) * (o.spd || 230), vy: Math.sin(q) * (o.spd || 230), life: o.life || 900, r: o.r || 13,
        opts: opts({ base: base * f, launch: 0, pop: 150 }), hit: new Set(), sp: sp.sp, el, t: 0, pierce: o.pierce ?? true, vfx: sp.vfx, burst: sp.burst || sp.vfx || sp.accent, vfxScale: sp.burst ? 0.75 : undefined, homing: o.homing, back: o.back, boom: o.boom, boomBase: base * f });
      if (o.delay) C.later(o.delay, fire); else fire();
    },
    beam: (L, W, d, dl, f, off = 0) => {
      const [dx, dy] = DV[d], rect = dx ? { x: dx > 0 ? a.x : a.x - L, y: a.y - 14 - W / 2 + off, w: L, h: W } : { x: a.x - W / 2 + off, y: dy > 0 ? a.y - 10 : a.y - L, w: W, h: L };
      if (sp.vfx) { for (let k = 1; k <= 4; k++) { const f2 = vfxAt(sp.vfx, a.x + dx * k * L / 4.4 + (dx ? 0 : off), a.y + dy * k * L / 4.4 + (dx ? off : 0), 0.9, { lift: 12, delay: dl - 240 + k * 60, flip: d === 3 }); if (f2) world.fx.push(f2); } }
      else world.fx.push(FXA(fxDir(sp.fx, d), a.x + (dx ? 0 : off), a.y + (dx ? off : 0), 1, { delay: Math.max(0, dl - 280), filter }));
      world.strikes.push({ owner: a, team: a.team, rect, delay: dl, opts: opts({ base: base * f, launch: 200 }), hit: new Set() });
    },
    dash: (t, speed, f, backward, o) => {
      if (backward) a.dir = (a.dir + 2) % 4;
      a.dash = { t, speed, hit: new Set(), opts: opts(Object.assign({ base: base * f, launch: 230 }, o)) }; a.invuln = Math.max(a.invuln || 0, t + 40); a.castLen = Math.max(a.castLen || 0, t + 60); a.state = 'cast'; dashSwing(a);   // (the whole swing over the dash: combat.js)
      world.fx.push(FXA(fxDir(sp.fx, a.dir), a.x + DV[a.dir][0] * 40, a.y, 1, { filter }));
    },
    blink: () => {
      const at = findOpen(world, tp.x + Math.cos(ang) * 26, tp.y + Math.sin(ang) * 18); world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: ELEMENTS[el].col });
      a.x = at.x; a.y = at.y; a.dir = dirTo(tp.x - a.x, tp.y - a.y); a.invuln = Math.max(a.invuln || 0, 300); C.hitAt(a.x, a.y, R + 8, 90, 1, 230);
    },
    call: (x, y) => world.summons.push({ sp: sp.sp, x, y, dir: a.dir, t: 0, dur: 1100, pal: Math.min(3, Math.floor(sp.tier / 2.5)), team: a.team }),
  };
  F.cast(C);
}

;
// ==== js/arcana2.js ====
'use strict';
// NEW ARCANA: skill cards whose moves no other card has (twelve here, then six and five more below: ARCANA2 holds them all). Each is an Arcana (a skill card with no monster, from Summons,
// hoards and rich chests like the rest: ARCANA_CARDS) built on one of the usual skill types, with a FORM of its own added to
// skillforms.js after the other cards were dealt theirs, so no existing card changes. Effects are the game's own Spellcraft art.
// The lasting ones (orbit, mine, vortex, circle, hedge, cloud, wake, star) run on world timers and stop if the caster falls.
//   wv01 Chain Spark      lightning  bolt    the spark hops from foe to foe, a little weaker each hop
//   wv02 Gale Spiral      wind       bolt    shots wind out from you in a widening spiral
//   wv03 Frost Orbit      ice        nova    three shards circle you for four seconds, cutting what they touch
//   wv04 Ember Mine       fire       pillar  a mine waits on the ground and bursts when a foe steps near
//   wv05 Abyss Maelstrom  dark       pillar  a vortex keeps pulling foes in and grinding them, then bursts
//   wv06 Mending Circle   holy       nova    a circle at your feet heals you and your friends, and stings foes inside
//   wv07 Briar Hedge      poison     quake   a hedge of thorns across your path, hurting and slowing what crosses
//   wv08 Doom Brand       dark       pillar  brands a foe; a moment later the brand erupts for heavy damage
//   wv09 Root Snare       earth      quake   roots the three nearest foes in place
//   wv10 Hail Cloud       ice        rain    a cloud follows you, dropping hail on a foe near you again and again
//   wv11 Ember Wake       fire       nova    for a while your footsteps leave little flames behind
//   wv12 Sentinel Star    holy       pillar  a star hangs where you stood and zaps the nearest foe for a while
const ARCANA2 = {
  wv01: ['Chain Spark',     'bolt',   'lightning', 'crit',    FX.LIGHTNING, 'chain',    0, { vfx: 'ex_lightning_impact_small', art: 'ex_lightning_aura_loop' }],
  wv02: ['Gale Spiral',     'bolt',   'wind',      'swift',   FX.WIND,      'spiral',   4, { vfx: 'ex_wind_projectile', burst: 'ex_wind_impact_small', art: 'ex_wind_aura_loop' }],
  wv03: ['Frost Orbit',     'nova',   'ice',       'frost',   FX.ICE,       'orbit',    6, { vfx: 'ex_ice_impact_small', art: 'ex_ice_aura_loop' }],
  wv04: ['Ember Mine',      'pillar', 'fire',      'burst',   FX.EXPLODE,   'mine',     0, { vfx: 'ex_fire_impact_large', art: 'ex_fire_aura_loop' }],
  wv05: ['Abyss Maelstrom', 'pillar', 'dark',      'vamp',    FX.VORTEX,    'vortex',   7, { vfx: 'ex_void_portal_loop', art: 'ex_void_portal_loop' }],
  wv06: ['Mending Circle',  'nova',   'holy',      'regen',   FX.HOLY,      'mend',     2, { vfx: 'ex_heal_sparkle', art: 'ex_summoning_circle' }],
  wv07: ['Briar Hedge',     'quake',  'poison',    'thorns',  FX.SPIKE,     'hedge',    4, { vfx: 'ex_poison_impact_small', art: 'ex_poison_aura_loop' }],
  wv08: ['Doom Brand',      'pillar', 'dark',      'last',    FX.VORTEX,    'doom',     3, { vfx: 'ex_dark_impact_large', art: 'ex_debuff_aura' }],
  wv09: ['Root Snare',      'quake',  'earth',     'hide',    FX.SPIKE,     'snare',    1, { vfx: 'ex_earth_impact_small', art: 'ex_earth_aura_loop' }],
  wv10: ['Hail Cloud',      'rain',   'ice',       'mana',    FX.ICE,       'cloud',    5, { vfx: 'ex_water_impact_small', art: 'ex_water_aura_loop' }],
  wv11: ['Ember Wake',      'nova',   'fire',      'frenzy',  FX.FLAME,     'wake',     1, { vfx: 'ex_fire_impact_small', art: 'ex_fire_cast' }],
  wv12: ['Sentinel Star',   'pillar', 'holy',      'barrier', FX.HOLY,      'sentinel', 6, { vfx: 'ex_holy_impact_small', art: 'ex_holy_aura_loop' }],
};
// a lasting effect: fn(k) every `every` ms, n times, while the caster stands and the world is the same
const a2Repeat = (C, every, n, fn, start = 0) => { const w = C.world, step = k => { if (k >= n || C.a.dead || GAME.world !== w) return; fn(k); w.timers.push({ t: every, fn: () => step(k + 1) }); }; w.timers.push({ t: start, fn: () => step(0) }); };
const a2Foes = (C, x, y, r) => enemiesOf(C.world, C.a).filter(o => !o.dead && Math.hypot(o.x - x, o.y - y) < r).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));
const a2Mote = (C, x, y, n = 3, life = 380) => { const col = ELEMENTS[C.sp.el].col; for (let i = 0; i < n; i++) C.world.particles.push({ x: x + rand(-4, 4), y: y + rand(-3, 3), vx: rand(-10, 10), vy: rand(-30, -10), t: 0, life, col, size: 2 }); };
const a2Fx = (C, key, x, y, sc = 0.8, dl = 0) => { const f = vfxAt(key, x, y, sc, { lift: 8, delay: dl }); if (f) C.world.fx.push(f); };
// RANK BONUSES: from rank S (tier 6), and again at SSS (tier 8), each move grows (a2Up = 0, 1 or 2); ARCANA2_UP says how, in the card text
const a2Up = C => (C.sp.tier >= 8 ? 2 : C.sp.tier >= 6 ? 1 : 0);
const ARCANA2_UP = { chain: 'two more hops', spiral: 'eight more shots', orbit: 'one more shard', mine: 'a wider burst', vortex: 'a longer pull',
  mend: 'stronger healing', wake: 'a longer trail', doom: 'a bigger eruption', sentinel: 'two more seconds', hedge: 'a longer hedge', snare: 'one more foe', cloud: 'a longer storm' };
const ARCANA2_FORMS = {
  bolt: {
    chain: { text: 'A spark that hops from foe to foe, up to five, each hop a little weaker.', cast: C => {
      const seen = new Set(); let at = { x: C.a.x, y: C.a.y };
      for (let k = 0; k < 5 + 2 * a2Up(C); k++) {
        const o = a2Foes(C, at.x, at.y, k ? 90 : 170).find(q => !seen.has(q)); if (!o) break; seen.add(o);
        C.hitAt(o.x, o.y, 16, 60 + k * 120, 0.75 * Math.pow(0.85, k), 0);
        const from = at; C.later(60 + k * 120, () => { for (let j = 1; j < 5; j++) a2Mote(C, from.x + (o.x - from.x) * j / 5, from.y + (o.y - from.y) * j / 5 - 12, 1, 220); });
        at = { x: o.x, y: o.y };
      }
      if (!seen.size) C.hitAt(C.ahead(50).x, C.ahead(50).y, 18, 60, 0.6, 0);
    } },
    spiral: { text: 'Twenty-four shots wind out from you in a widening spiral, twice round.', cast: C => { for (let k = 0; k < 24 + 8 * a2Up(C); k++) C.shot(C.ang0 + k * 0.524, 0.3, { delay: k * 40, spd: 170 + k * 5, life: 800 }); } },
  },
  nova: {
    orbit: { text: 'Three shards circle you for four seconds, cutting whatever they touch.', cast: C => a2Repeat(C, 200, 20, k => {
      const N = 3 + a2Up(C); for (let j = 0; j < N; j++) { const q = k * 0.55 + j * Math.PI * 2 / N, x = C.a.x + Math.cos(q) * 36, y = C.a.y + Math.sin(q) * 25; if (k % 2 === j % 2) a2Fx(C, 'ex_ice_projectile', x, y - 6, 0.45); if (k % 2 === 0) C.still(x, y, 18, 0, 0.16); }
    }) },
    mend: { text: 'A circle at your feet for four seconds: it heals you and friends inside it, and stings foes.', cast: C => {
      const x = C.a.x, y = C.a.y, R = C.R + 10;
      a2Repeat(C, 500, 8, k => {
        C.world.rings.push({ x, y, r: R, t: 0, col: ELEMENTS.holy.col }); a2Mote(C, x + rand(-R, R) * 0.6, y, 2);
        for (const f of C.world.actors) if (!f.dead && (f === C.a || (f.team === C.a.team && (f.kind === 'player' || f.pet))) && Math.hypot(f.x - x, f.y - y) < R) heal(C.world, f, f.maxHp * (0.025 + 0.01 * a2Up(C)), true);
        C.still(x, y, R, 0, 0.12);
      });
    } },
    wake: { text: 'For four seconds your footsteps leave little flames that burn foes who walk through them.', cast: C => a2Repeat(C, 180, 22 + 8 * a2Up(C), k => {
      const x = C.a.x, y = C.a.y + 2; if (k % 3 === 0) a2Fx(C, 'ex_fire_impact_small', x, y, 0.45); else a2Mote(C, x, y, 1, 600); C.world.timers.push({ t: 0, fn: () => C.still(x, y, 14, 0, 0.1) }); C.world.timers.push({ t: 500, fn: () => C.still(x, y, 14, 0, 0.1) });
    }) },
  },
  pillar: {
    mine: { text: 'A mine waits on the ground for eight seconds and bursts, very hard, when a foe steps near.', cast: C => {
      const x = C.tp.x, y = C.tp.y; let gone = false;
      a2Repeat(C, 150, 54, k => {
        if (gone) return; if (k % 4 === 0) C.world.rings.push({ x, y, r: 10, t: 0, col: ELEMENTS.fire.col });
        if (a2Foes(C, x, y, 28).length || k === 53) { gone = true; C.hitAt(x, y, C.R + 12 + 10 * a2Up(C), 0, 1.7, 260); }
      });
    } },
    vortex: { text: 'A vortex keeps pulling foes in and grinding them for two seconds, then bursts.', cast: C => {
      const x = C.tp.x, y = C.tp.y;
      { const N = 8 + 3 * a2Up(C); a2Repeat(C, 300, N, k => { C.drag(x, y, 90); C.still(x, y, 32, 0, 0.14); if (k % 2 === 0) a2Fx(C, C.sp.vfx, x, y, 0.7); if (k === N - 1) C.hitAt(x, y, C.R + 6, 120, 0.7, 220); }); }
    } },
    doom: { text: 'Brands the nearest foe; two and a half seconds later the brand erupts, very hard, around it.', cast: C => {
      const o = a2Foes(C, C.a.x, C.a.y, 170)[0] || null, spot = o ? null : { x: C.tp.x, y: C.tp.y };
      a2Repeat(C, 500, 5, k => { const p = o && !o.dead ? o : spot || o; if (p) { C.world.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: ELEMENTS.dark.col }); if (k % 2 === 0) a2Fx(C, 'ex_debuff_aura', p.x, p.y, 0.5); } });
      C.later(2500, () => { if (C.a.dead) return; const p = o && !o.dead ? o : spot || o; if (p) C.hitAt(p.x, p.y, C.R + 10, 0, 2.2 + 0.5 * a2Up(C), 280); });
    } },
    sentinel: { text: 'A star hangs where you stood for six seconds, zapping the nearest foe twice a second.', cast: C => {
      const x = C.a.x, y = C.a.y - 26;
      a2Repeat(C, 500, 12 + 4 * a2Up(C), k => { a2Mote(C, x, y, 2, 420); if (k % 3 === 0) a2Fx(C, 'ex_holy_aura_loop', x, y + 20, 0.4);
        const o = a2Foes(C, x, y + 26, 150)[0]; if (o) { for (let j = 1; j < 4; j++) a2Mote(C, x + (o.x - x) * j / 4, y + (o.y - 14 - y) * j / 4, 1, 200); C.hitAt(o.x, o.y, 14, 40, 0.2, 0); } });
    } },
  },
  quake: {
    hedge: { text: 'A hedge of thorns across your path for four seconds, hurting and slowing all who cross it.', cast: C => {
      const q0 = C.ahead(46), [dx, dy] = DV[C.a.dir], pts = [-2, -1, 0, 1, 2].map(s => ({ x: q0.x - dy * s * 18, y: q0.y + dx * s * 14 }));
      a2Repeat(C, 400, 10 + 4 * a2Up(C), k => { for (const [pi, p] of pts.entries()) { if ((k + pi) % 3 === 0) a2Fx(C, 'ex_poison_impact_small', p.x, p.y, 0.4); C.still(p.x, p.y, 15, 0, 0.12); for (const o of a2Foes(C, p.x, p.y, 18)) { o.status = o.status || {}; o.status.slow = Math.max(o.status.slow || 0, 700); } } });
    } },
    snare: { text: 'Roots the three nearest foes in place for a moment and hurts them.', cast: C => {
      const L = a2Foes(C, C.a.x, C.a.y, 160).slice(0, 3 + a2Up(C)); if (!L.length) { C.hitAt(C.ahead(40).x, C.ahead(40).y, 20, 80, 0.6, 0); return; }
      L.forEach((o, k) => { C.hitAt(o.x, o.y, 16, 80 + k * 90, 0.55, 0); C.later(100 + k * 90, () => { if (!o.dead && !o.boss) { o.vx = o.vy = 0; o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1400); } }); });
    } },
  },
  rain: {
    cloud: { text: 'A cloud follows you for five seconds, dropping hail on a foe near you again and again.', cast: C => a2Repeat(C, 550, 9 + 3 * a2Up(C), k => {
      a2Fx(C, 'ex_water_aura_loop', C.a.x, C.a.y - 34, 0.5);
      const L = a2Foes(C, C.a.x, C.a.y, 130); const o = L.length ? L[k % L.length] : null; if (o) C.hitAt(o.x, o.y, 18, 60, 0.32, 0);
    }) },
  },
};
for (const [arch, forms] of Object.entries(ARCANA2_FORMS)) Object.assign(SKILL_FORMS[arch], forms);
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2)) {
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{  // the card text says what rank S and SSS add (cardSpell's formText)
  const cs = cardSpell;
  cardSpell = c => { const sp = cs(c); if (sp && c && ARCANA2[c.sp] && sp.formText) { const u = ARCANA2_UP[sp.form]; sp.formText += ` Rank S: ${u}, twice at SSS${(c.tier || 0) >= 8 ? ' ✓✓' : (c.tier || 0) >= 6 ? ' ✓' : ''}.`; } return sp; };
}
// ---- the second wave: six more moves of their own (same rules as above: their own forms, rank S / SSS bonuses, Arcana pool)
//   wv13 Frozen Lane   ice        quake  a strip of ice ahead for four seconds freezes foes standing on it
//   wv14 Swap Step     wind       dash   you trade places with the nearest foe and strike it, leaving it dizzy
//   wv15 Life Tether   dark       beam   a tether to the nearest foe drains it for three seconds, healing you as it goes
//   wv16 Rewind        holy       nova   three seconds later your health goes back up to what it was when you cast it
//   wv17 Hex Link      poison     rain   links up to four foes for five seconds: a share of every hit on one spreads to the rest
//   wv18 Overcharge    lightning  nova   your next three spells give back the MP they cost
const ARCANA2B = {
  wv13: ['Frozen Lane',  'quake', 'ice',       'frost',   FX.ICE,       'lane',      3, { vfx: 'ex_ice_impact_small', art: 'ex_ice_cast' }],
  wv14: ['Swap Step',    'dash',  'wind',      'evade',   FX.WIND,      'swap',      5, { vfx: 'ex_teleport_in', art: 'ex_teleport_out' }],
  wv15: ['Life Tether',  'beam',  'dark',      'vamp',    FX.VORTEX,    'tether',    2, { vfx: 'ex_dark_impact_small', art: 'ex_dark_aura_loop' }],
  wv16: ['Rewind',       'nova',  'holy',      'last',    FX.HOLY,      'rewind',    6, { vfx: 'ex_heal_sparkle', art: 'ex_holy_cast' }],
  wv17: ['Hex Link',     'rain',  'poison',    'venom',   FX.ROCKS,     'hexlink',   1, { vfx: 'ex_poison_impact_small', art: 'ex_poison_cast' }],
  wv18: ['Overcharge',   'nova',  'lightning', 'mana',    FX.LIGHTNING, 'overcharge', 4, { vfx: 'ex_lightning_impact_small', art: 'ex_lightning_cast' }],
};
Object.assign(ARCANA2_UP, { lane: 'a longer lane', swap: 'a longer daze', tether: 'a longer drain', rewind: 'a little extra healing', hexlink: 'a bigger share', overcharge: 'one more free spell' });
const HEX = { share: 0.3, ms: 5000 };
Object.assign(SKILL_FORMS.quake, {
  lane: { text: 'A strip of ice ahead of you for four seconds; foes standing on it freeze.', cast: C => {
    const pts = [1, 2, 3, 4, 5].map(k => C.ahead(k * 22));
    a2Repeat(C, 400, 10 + 4 * a2Up(C), k => { for (const [pi, p] of pts.entries()) { if ((k + pi) % 3 === 0) a2Fx(C, 'ex_ice_impact_small', p.x, p.y, 0.4); for (const o of a2Foes(C, p.x, p.y, 16)) { o.status = o.status || {}; o.status.freeze = Math.max(o.status.freeze || 0, 900); } C.still(p.x, p.y, 15, 0, 0.08); } });
  } },
});
Object.assign(SKILL_FORMS.dash, {
  swap: { text: 'You trade places with the nearest foe and strike it, leaving it dizzy.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 170).find(q => !q.boss); if (!o) { C.blink(); return; }
    const ax = C.a.x, ay = C.a.y; a2Fx(C, 'ex_teleport_out', ax, ay, 0.6); a2Fx(C, 'ex_teleport_in', o.x, o.y, 0.6);
    C.a.x = o.x; C.a.y = o.y; o.x = ax; o.y = ay; C.a.dir = dirTo(o.x - C.a.x, o.y - C.a.y); C.a.invuln = Math.max(C.a.invuln || 0, 300);
    C.hitAt(o.x, o.y, 18, 60, 1.1, 120); C.later(80, () => { if (!o.dead) { o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 900 + 500 * a2Up(C)); } });
  } },
});
Object.assign(SKILL_FORMS.beam, {
  tether: { text: 'A tether to the nearest foe drains it for three seconds, healing you as it goes.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 150)[0]; if (!o) { C.beam(150, 30, C.a.dir, 260, 0.6); return; }
    const n = 10 + 4 * a2Up(C), T = { a: C.a, o, until: performance.now() + n * 300 }; (C.world.tethers = C.world.tethers || []).push(T);   // (the line: drawn below)
    a2Repeat(C, 300, n, () => {
      if (Math.hypot(o.x - C.a.x, o.y - C.a.y) > 200) T.until = 0;
      if (o.dead || Math.hypot(o.x - C.a.x, o.y - C.a.y) > 200) return;
      const h0 = o.hp; C.still(o.x, o.y, 14, 0, 0.22); C.later(170, () => { const got = Math.max(0, h0 - o.hp); if (got > 0) heal(C.world, C.a, got, true); });
    });
  } },
});
Object.assign(SKILL_FORMS.nova, {
  rewind: { text: 'Three seconds later your health goes back up to what it was when you cast it.', cast: C => {
    const a = C.a, hp0 = a.hp; C.world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: ELEMENTS.holy.col }); a2Fx(C, 'ex_heal_sparkle', a.x, a.y, 0.6);
    a2Repeat(C, 600, 5, k => { if (k < 4) a2Mote(C, a.x, a.y - 14, 2, 400); else { const back = Math.max(0, hp0 - a.hp) + a.maxHp * 0.04 * a2Up(C); if (back > 0) heal(C.world, a, back); a2Fx(C, 'ex_holy_cast', a.x, a.y, 0.7); } });
  } },
  overcharge: { text: 'Charges you up: your next three spells give back all the MP they cost.', cast: C => {
    const a = C.a; a.freeCasts = 3 + a2Up(C); a.freeCastT = 20000; a2Fx(C, 'ex_lightning_cast', a.x, a.y, 0.7); floatText(C.world, a.x, a.y - 46, `FREE SPELLS ×${a.freeCasts}`, ELEMENTS.lightning.col, 7);
  } },
});
Object.assign(SKILL_FORMS.rain, {
  hexlink: { text: 'Links up to four foes for five seconds: a share of every hit on one spreads to the rest.', cast: C => {
    const L = a2Foes(C, C.tp.x, C.tp.y, 110).slice(0, 4); if (!L.length) return; const link = { list: L, until: performance.now() + HEX.ms, share: HEX.share + 0.1 * a2Up(C), owner: C.a };
    for (const o of L) { o.hexLink = link; C.hitAt(o.x, o.y, 14, 60, 0.3, 0); }
    a2Repeat(C, 1000, 5, () => { for (const o of L) if (!o.dead && o.hexLink === link) { a2Fx(C, 'ex_poison_impact_small', o.x, o.y - 6, 0.3); } });
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2B)) {
  ARCANA2[id] = ARCANA2B[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{  // Hex Link: a share of a hit on a linked foe lands on the others too (not passed on again, not from a shared hit)
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const L = def && def.hexLink, h0 = def && def.hp, r = dd(world, att, def, opts);
    if (L && performance.now() < L.until && !(opts && opts.hexShared) && att && att.team === L.owner.team) {
      const lost = Math.max(0, h0 - def.hp);
      if (lost > 0) for (const o of L.list) if (o !== def && !o.dead && o.hexLink === L) { o.invuln = 0; dd(world, att, o, { base: lost * L.share, hexShared: true, pop: 0, push: 0, launch: 0 }); }
    }
    return r;
  };
  // Overcharge: the next spells give their MP back the moment they are cast
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const free = a && a.freeCasts > 0 && sp && sp.form !== 'overcharge' && a.kind === 'player';
    const r = cs(world, a, sp, ...rest);
    if (free) { a.mp = Math.min(a.maxMp || a.mp, a.mp + (sp.mp || 0)); a.freeCasts--; if (!a.freeCasts) floatText(world, a.x, a.y - 46, 'charge spent', '#c9c1a8', 6.5); }
    return r;
  };
}
// A GOLD DOT on every card with a new move, wherever a card is drawn (deck, collection, summons), as in the Monster Book's ARCANA tab
{
  const df = drawCardFront;
  drawCardFront = (c, x0, y0, w0, h0, now, opt) => {
    const r = df(c, x0, y0, w0, h0, now, opt);
    if (c && !c.fusion && ARCANA2[c.sp] && w0 >= 24) {
      const rr = Math.max(1.6, w0 * 0.028), x = x0 + w0 * 0.13, y = y0 + h0 * 0.075;
      ctx.save(); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y, rr + 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    return r;
  };
}
// LIFE TETHER's line: a soft, gently waving dark beam from you to the foe being drained (world.tethers, drawn over the scene)
{
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => {
    const r = tf(game, now), w = game.world; if (!w || !w.tethers || !w.tethers.length || game.scene !== 'world' || !w.cam) return r;
    w.tethers = w.tethers.filter(T => now < T.until && !T.a.dead && !T.o.dead); const Z = w.zoom || ZOOM;
    for (const T of w.tethers) {
      const ax = (T.a.x - w.cam.x) * Z, ay = (T.a.y - 14 - w.cam.y) * Z, bx = (T.o.x - w.cam.x) * Z, by = (T.o.y - 14 - w.cam.y) * Z, nx = -(by - ay), ny = bx - ax, L = Math.hypot(nx, ny) || 1;
      ctx.save(); ctx.lineCap = 'round';
      for (const [wd, col, al] of [[4 * Z, '#5a2a8a', 0.35], [1.6 * Z, '#c89aff', 0.8]]) {
        ctx.strokeStyle = col; ctx.globalAlpha = al * Math.min(1, (T.until - now) / 300); ctx.lineWidth = wd; ctx.beginPath();
        for (let k = 0; k <= 10; k++) { const t = k / 10, s = Math.sin(t * Math.PI) * Math.sin(now / 120 + t * 6) * 3 * Z; const x = ax + (bx - ax) * t + nx / L * s, y = ay + (by - ay) * t + ny / L * s; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.restore();
    }
    return r;
  };
}
{  // the small card tiles (collection, deck circuit, the table games): the same dot, at the top middle (the corners hold element and rank)
  const tf = drawTFCard;
  drawTFCard = (c, x, y, w, h, now, opt) => {
    const r = tf(c, x, y, w, h, now, opt);
    if (c && !c.fusion && ARCANA2[c.sp] && w >= 16) { const rr = Math.max(1.5, w * 0.045), cx = x + w / 2, cy = y + Math.max(3, h * 0.05);
      ctx.save(); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(cx, cy, rr + 0.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    return r;
  };
}
// ---- the third wave: five more moves of their own
//   wv19 Echo           dark   nova    a moment later your last spell (not Echo) is cast again, at 60% power
//   wv20 Phase Shift    wind   dash    for 1.6 s nothing can touch you, you run faster and foes you pass through are cut
//   wv21 Guard Breaker  earth  quake   a shockwave around you that breaks every raised monster guard (a BREAK RUSH opens) and hurts the rest
//   wv22 Golden Touch   holy   pillar  a golden burst at your target: foes it marks drop twice the gold if they fall within 6 s
//   wv23 Ember Strikes  fire   nova    your next five normal attacks each set off a little burst of fire on the foe they hit
const ARCANA2C = {
  wv19: ['Echo',          'nova',   'dark',  'mana',   FX.VORTEX,  'echo',    1, { vfx: 'ex_arcane_impact_small', art: 'ex_arcane_portal_loop' }],
  wv20: ['Phase Shift',   'dash',   'wind',  'evade',  FX.WIND,    'phase',   6, { vfx: 'ex_wind_impact_small', art: 'ex_teleport_in' }],
  wv21: ['Guard Breaker', 'quake',  'earth', 'unstop', FX.ROCKS,   'breaker', 0, { vfx: 'ex_shield_break', art: 'ex_shield_break' }],
  wv22: ['Golden Touch',  'pillar', 'holy',  'brutal', FX.HOLY,    'midas',   2, { vfx: 'ex_buff_aura', art: 'ex_buff_aura' }],
  wv23: ['Ember Strikes', 'nova',   'fire',  'frenzy', FX.FLAME,   'strikes', 7, { vfx: 'ex_fire_impact_small', art: 'ex_fire_projectile' }],
};
Object.assign(ARCANA2_UP, { echo: 'a stronger echo', phase: 'a longer phase', breaker: 'a wider shockwave', midas: 'even more gold', strikes: 'two more strikes' });
const MIDAS = { ms: 6000 };
Object.assign(SKILL_FORMS.nova, {
  echo: { text: 'A moment later your last spell is cast again, at 60% power.', cast: C => {
    const a = C.a, last = a.lastSpell; a2Fx(C, 'ex_arcane_cast', a.x, a.y, 0.6);
    if (!last) { floatText(C.world, a.x, a.y - 44, 'Nothing to echo yet', '#c9c1a8', 7); return; }
    C.later(700, () => { if (a.dead || GAME.world !== C.world) return; const sp = { ...last, power: Math.round(last.power * (0.6 + 0.15 * a2Up(C))), echoed: true }; castSpell(C.world, a, sp, 0); floatText(C.world, a.x, a.y - 46, `ECHO: ${last.name}`, '#c8a8ff', 7); });
  } },
  strikes: { text: 'Your next five normal attacks each set off a little burst of fire on the foe they hit.', cast: C => {
    const a = C.a; a.emberHits = 5 + 2 * a2Up(C); a.emberSp = { power: C.sp.power, el: 'fire' }; a2Fx(C, 'ex_fire_cast', a.x, a.y, 0.6); floatText(C.world, a.x, a.y - 46, `EMBER STRIKES ×${a.emberHits}`, ELEMENTS.fire.col, 7);
  } },
});
Object.assign(SKILL_FORMS.dash, {
  phase: { text: 'For a moment nothing can touch you: you run faster, and foes you pass through are cut.', cast: C => {
    const a = C.a, ms = 1600 + 500 * a2Up(C), spd = a.spd; a.invuln = Math.max(a.invuln || 0, ms); a.spd = spd * 1.5; a.phaseUntil = performance.now() + ms; a2Fx(C, 'ex_teleport_out', a.x, a.y, 0.6);
    a2Repeat(C, 160, Math.round(ms / 160), k => { a2Mote(C, a.x, a.y - 10, 2, 300); C.still(a.x, a.y, 16, 0, 0.14); if (k === Math.round(ms / 160) - 1) { a.spd = spd; a2Fx(C, 'ex_teleport_in', a.x, a.y, 0.6); } });
    C.later(ms + 200, () => { if (a.spd > spd) a.spd = spd; });
  } },
});
Object.assign(SKILL_FORMS.quake, {
  breaker: { text: 'A shockwave around you breaks every raised monster guard and hurts everything it reaches.', cast: C => {
    const a = C.a, R = 70 + 15 * a2Up(C); a2Fx(C, 'ex_shield_break', a.x, a.y, 0.9);
    for (let k = 1; k <= 3; k++) C.world.rings.push({ x: a.x, y: a.y, r: R * k / 3, t: -k * 90, col: ELEMENTS.earth.col });
    for (const o of a2Foes(C, a.x, a.y, R)) {
      if (o.fgUp > 0 && typeof FOEGUARD !== 'undefined') {   // as when a guard is worn down (foeguard.js): it reels and a BREAK RUSH opens
        o.fgSt = 0; o.fgUp = 0; o.fgBroken = FOEGUARD.broken; o.fgCd = FOEGUARD.broken + rand(FOEGUARD.rest[0], FOEGUARD.rest[1]);
        o.state = 'hurt'; o.stun = Math.max(FOEGUARD.stun, RUSH.ms); setAnim(o, 'hurt'); o.rush = 0; o.rushUntil = performance.now() + RUSH.ms;
        floatText(C.world, o.x, o.y - (o.h || 26) * (o.scale || 1) - 10, 'GUARD BROKEN! · RUSH!', '#ffb36a', 9); if (typeof SFX !== 'undefined') SFX.guardBreak();
      }
      C.still(o.x, o.y, 16, 120, 0.7);
    }
  } },
});
Object.assign(SKILL_FORMS.pillar, {
  midas: { text: 'A golden burst at your target: foes it marks drop twice the gold if they fall within six seconds.', cast: C => {
    C.hitAt(C.tp.x, C.tp.y, C.R + 6, 120, 0.8, 200, { midas: 2 + a2Up(C) }); a2Fx(C, 'ex_buff_aura', C.tp.x, C.tp.y, 0.7, 120);
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2C)) {
  ARCANA2[id] = ARCANA2C[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{
  const cs = castSpell;   // Echo remembers the last spell you cast (never an echo, never Echo itself)
  castSpell = (world, a, sp, ...rest) => { const r = cs(world, a, sp, ...rest); if (a && sp && !sp.echoed && sp.form !== 'echo' && !sp.sup) a.lastSpell = sp; return r; };
  const dd = dealDamage;   // Golden Touch marks; Ember Strikes fire on normal hits
  dealDamage = (world, att, def, opts) => {
    if (opts && opts.midas && def && def.kind === 'monster') { def.midas = opts.midas; def.midasUntil = performance.now() + MIDAS.ms; }
    const r = dd(world, att, def, opts);
    if (att && att.emberHits > 0 && def && def !== att && def.kind === 'monster' && opts && !opts.spell && !opts.ember) {
      att.emberHits--; const S = att.emberSp || { power: 30 };
      world.timers.push({ t: 60, fn: () => { strike(world, att, def.x, def.y, 20, 0, { base: S.power * 0.35, el: 'fire', spell: true, ember: true, pop: 40, push: 10 }); const f = vfxAt('ex_fire_impact_small', def.x, def.y, 0.5, { lift: 8 }); if (f) world.fx.push(f); } });
    }
    return r;
  };
}
{  // Golden Touch: a marked foe that falls in time pays its gold again (x2 in all, x3 / x4 at rank S / SSS)
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (m && m.midas > 1 && performance.now() < (m.midasUntil || 0) && typeof gainGold === 'function') { gainGold(game, w, m, m.midas - 1); m.midas = 0; }
    return r;
  };
}
// ---- the fourth wave: five more moves of their own
//   wv24 Snowball      ice        quake   a snowball rolls ahead, growing bigger and hitting harder the further it goes
//   wv25 Time Warp     lightning  nova    your other two spells are ready again at once
//   wv26 Mana Spring   holy       nova    a spring at your feet for five seconds: standing in it refills your MP
//   wv27 Banish        dark       pillar  the nearest foe (not a boss) is sent away for a moment and comes back dazed and hurt
//   wv28 Grapple Hook  earth      beam    a hook yanks a far foe (not a boss) right up to you, stuns and hurts it
const ARCANA2D = {
  wv24: ['Snowball',     'quake',  'ice',       'frost',   FX.ICE,       'snowball', 2, { vfx: 'ex_ice_impact_small', art: 'ex_water_projectile' }],
  wv25: ['Time Warp',    'nova',   'lightning', 'frenzy',  FX.LIGHTNING, 'timewarp', 6, { vfx: 'ex_lightning_impact_small', art: 'ex_arcane_aura_loop' }],
  wv26: ['Mana Spring',  'nova',   'holy',      'mana',    FX.HOLY,      'spring',   3, { vfx: 'ex_heal_sparkle', art: 'ex_soul_wisp' }],
  wv27: ['Banish',       'pillar', 'dark',      'last',    FX.VORTEX,    'banish',   5, { vfx: 'ex_void_portal_close', art: 'ex_void_portal_open' }],
  wv28: ['Grapple Hook', 'beam',   'earth',     'unstop',  FX.ROCKS,     'grapple',  0, { vfx: 'ex_earth_impact_small', art: 'ex_earth_projectile' }],
};
Object.assign(ARCANA2_UP, { snowball: 'a longer roll', timewarp: 'a little MP back too', spring: 'a faster spring', banish: 'a longer banishment', grapple: 'a longer reach' });
Object.assign(SKILL_FORMS.quake, {
  snowball: { text: 'A snowball rolls ahead of you, growing bigger and hitting harder the further it goes.', cast: C => {
    const n = 7 + 2 * a2Up(C);
    for (let k = 1; k <= n; k++) { const q = C.ahead(k * 22), r = 10 + k * 2.5; C.later(k * 110, () => a2Fx(C, 'ex_ice_impact_small', q.x, q.y, 0.3 + k * 0.06)); C.still(q.x, q.y, r, k * 110, 0.2 + k * 0.07); }
  } },
});
Object.assign(SKILL_FORMS.nova, {
  timewarp: { text: 'Your other two spells are ready again at once.', cast: C => {
    const a = C.a, mine = a.castSlot; let n = 0; for (let i = 0; i < 3; i++) if (i !== mine && a.cds && a.cds[i] > 0) { a.cds[i] = 0; n++; }
    if (a2Up(C) && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.05 * a2Up(C));
    a2Fx(C, 'ex_arcane_aura_loop', a.x, a.y, 0.7); C.world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: ELEMENTS.lightning.col });
    floatText(C.world, a.x, a.y - 46, n ? 'SPELLS READY' : 'Nothing to hurry', n ? ELEMENTS.lightning.col : '#c9c1a8', 7);
  } },
  spring: { text: 'A spring at your feet for five seconds: while you stand in it your MP fills up.', cast: C => {
    const a = C.a, x = a.x, y = a.y, R = 30;
    a2Repeat(C, 500 - 100 * a2Up(C), 10 + 2 * a2Up(C), k => {
      C.world.rings.push({ x, y, r: R, t: 0, col: '#9fd8ff' }); if (k % 2 === 0) a2Fx(C, 'ex_heal_sparkle', x, y, 0.4);
      if (Math.hypot(a.x - x, a.y - y) < R && a.maxMp) { a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.05); a2Mote(C, a.x, a.y - 16, 2, 380); }
    });
  } },
});
Object.assign(SKILL_FORMS.pillar, {
  banish: { text: 'The nearest foe (not a boss) is sent away for a moment, then comes back dazed and hurt.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 160).find(q => !q.boss && !q.miniBoss && q.guardian == null); if (!o) { C.hitAt(C.tp.x, C.tp.y, C.R, 80, 0.6, 0); return; }
    const x = o.x, y = o.y, ms = 2200 + 800 * a2Up(C); a2Fx(C, 'ex_void_portal_close', x, y, 0.7);
    o.banishT = ms; o.x = x + 4000; o.y = y; o.vx = o.vy = 0; o.state = 'hurt'; o.stun = ms + 200;
    C.later(ms, () => { if (o.dead) return; o.x = x; o.y = y; o.banishT = 0; o.invuln = 0; a2Fx(C, 'ex_void_portal_open', x, y, 0.7); C.hitAt(x, y, 18, 40, 1.1, 120); o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 900); });
  } },
});
Object.assign(SKILL_FORMS.beam, {
  grapple: { text: 'A hook yanks a far foe (not a boss) right up to you, then stuns and hurts it.', cast: C => {
    const a = C.a, reach = 220 + 40 * a2Up(C), o = a2Foes(C, a.x, a.y, reach).filter(q => !q.boss && !q.miniBoss && q.guardian == null).pop();
    if (!o) { C.beam(170, 26, a.dir, 260, 0.6); return; }
    const sx = o.x, sy = o.y, ang = Math.atan2(sy - a.y, sx - a.x), tx = a.x + Math.cos(ang) * 22, ty = a.y + Math.sin(ang) * 16;
    (C.world.tethers = C.world.tethers || []).push({ a, o, until: performance.now() + 360 });
    for (let k = 1; k <= 6; k++) C.later(k * 50, () => { if (o.dead) return; o.x = sx + (tx - sx) * k / 6; o.y = sy + (ty - sy) * k / 6; o.vx = o.vy = 0; });
    C.later(320, () => { if (o.dead) return; o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1100); o.invuln = 0; });
    C.hitAt(tx, ty, 16, 200, 0.9, 0); a2Fx(C, 'ex_earth_impact_small', tx, ty, 0.6, 340);
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2D)) {
  ARCANA2[id] = ARCANA2D[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
// ARCANA PAIRS: some New Arcana work together. Cast the first, then the second within ARCANA_PAIR.ms, and the second lands
// ARCANA_PAIR.mul harder with a small callout naming the pair (your own hero only; counted in pr.pairsFound for the book).
const ARCANA_PAIR = { ms: 4000, mul: 1.4, col: '#ffd860', list: [
  ['wv09', 'wv08', 'Sealed Fate'], ['wv13', 'wv24', 'Avalanche'], ['wv17', 'wv01', 'Conduit'], ['wv28', 'wv04', 'Trap Door'],
  ['wv05', 'wv21', 'Crushing Depths'], ['wv25', 'wv19', 'Deja Vu'], ['wv06', 'wv16', 'Second Dawn'], ['wv20', 'wv14', 'Blinkstep'],
] };
const arcanaPairsOf = id => ARCANA_PAIR.list.filter(P => P[0] === id || P[1] === id);
{
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const G = window.GAME, mine = G && world === G.world && a === world.player && sp && sp.sp && !sp.echoed;
    if (mine && a.lastArc && performance.now() - a.lastArc.t < ARCANA_PAIR.ms) {
      const P = ARCANA_PAIR.list.find(q => q[0] === a.lastArc.sp && q[1] === sp.sp);
      if (P) {
        sp = { ...sp, power: Math.round(sp.power * ARCANA_PAIR.mul) }; a.lastArc = null;
        floatText(world, a.x, a.y - 50, `PAIR · ${P[2]}`, ARCANA_PAIR.col, 8); world.rings.push({ x: a.x, y: a.y, r: 26, t: 0, col: ARCANA_PAIR.col });
        const pr = G.profile; if (pr) { pr.pairsFound = pr.pairsFound || {}; if (!pr.pairsFound[P[2]]) { pr.pairsFound[P[2]] = 1; G.toast(`New Arcana pair found: ${SPECIES[P[0]].name} then ${SPECIES[P[1]].name} = ${P[2]}`, ARCANA_PAIR.col); } }
        return cs(world, a, sp, ...rest);
      }
    }
    const r = cs(world, a, sp, ...rest);
    if (mine && ARCANA2[sp.sp]) a.lastArc = { sp: sp.sp, t: performance.now() };
    return r;
  };
}
// more pairs (a card can be in two), and the PAIR MASTER title for finding every one
ARCANA_PAIR.list.push(
  ['wv07', 'wv02', 'Thorn Storm'], ['wv03', 'wv12', 'Winter Sky'], ['wv11', 'wv23', 'Fire Dance'], ['wv18', 'wv10', 'Storm Front'],
  ['wv27', 'wv22', 'Pay Day'], ['wv26', 'wv18', 'Overflow'], ['wv15', 'wv06', 'Lifeline'],
);
if (typeof TITLE_BY !== 'undefined' && !TITLE_BY.pairmaster) {
  const t = { id: 'pairmaster', name: 'Pair Master', tier: 3, how: `Find all ${ARCANA_PAIR.list.length} Arcana pairs`, prog: pr => [Object.keys(pr.pairsFound || {}).length, ARCANA_PAIR.list.length] };
  TITLE_LIST.push(t); TITLE_BY.pairmaster = t; TITLE_PASSIVES.pairmaster = ['crit', 'mana', 'frenzy', 'burst'];
}

;
// ==== js/bgm.js ====
'use strict';
// MUSIC: the original games' own tracks (assets/bgm), looping seamlessly and crossfading as you cross into another zone or town.
// It runs through the sound effects' master volume (sfx.js), so 0 mutes it too. Which track goes where is the table below: the
// tracks were matched to the zones by how they measure (key, brightness, pace), so swapping one is a one-word change.
const BGM = {
  vol: 0.5, fade: 1.2, fadeFirst: 0.35, retry: 10000,
  tracks: { verdant: 'assets/bgm/verdant.ogg', twilight: 'assets/bgm/twilight.ogg', ember: 'assets/bgm/ember.ogg', frozen: 'assets/bgm/frozen.ogg', town: 'assets/bgm/town.ogg', home: 'assets/bgm/home.ogg' },
  zones: ['verdant', 'twilight', 'ember', 'frozen'],
  buf: {}, failed: {}, cur: null, now: null, gen: 0,
};
function bgmWant(w) {
  if (!w.overworld || !w.player) return BGM.cur;   // indoors, or down a rift: what was playing carries on
  const R = regionAt(w.player.x);
  if (!R || R.zone < 0 || inTown(w.player.x)) return R && R.key === 'town' ? 'home' : 'town';
  return BGM.zones[R.zone] || BGM.cur;
}
function bgmLoad(A, key) {
  return BGM.buf[key] || (BGM.buf[key] = fetch(BGM.tracks[key]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => A.ac.decodeAudioData(b)));
}
// CHILL TONE (2026-12-03, the user: "lower the music base volume more, make it blend with a chill vibe, it's too high tone").
// Every track now plays through one soft chain before the master: the bright top is shelved down and rolled off (BGM_TONE.shelf,
// .cut), a touch of warmth is kept low down, and the tracks play a little slower (BGM_TONE.rate), which also lowers them about a
// semitone. The chain is made once per sound context and shared by the crossfading tracks.
const BGM_TONE = { rate: 0.94, shelfHz: 1800, shelf: -7, cutHz: 3200, cutQ: 0.6, warmHz: 220, warm: 2 };
function bgmBus(A) {
  if (BGM.bus && BGM.busAc === A.ac) return BGM.bus;
  const ac = A.ac, hs = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), ls = ac.createBiquadFilter();
  hs.type = 'highshelf'; hs.frequency.value = BGM_TONE.shelfHz; hs.gain.value = BGM_TONE.shelf;
  lp.type = 'lowpass'; lp.frequency.value = BGM_TONE.cutHz; lp.Q.value = BGM_TONE.cutQ;
  ls.type = 'lowshelf'; ls.frequency.value = BGM_TONE.warmHz; ls.gain.value = BGM_TONE.warm;
  hs.connect(lp); lp.connect(ls); ls.connect(A.main || A.master);
  BGM.busAc = ac; return (BGM.bus = hs);
}
function bgmStart(A, key, buf) {
  const old = BGM.now, t = A.ac.currentTime, g = A.ac.createGain(), s = A.ac.createBufferSource();
  const fade = old ? BGM.fade : BGM.fadeFirst;   // (the first track of a sitting comes in quickly, not over a long fade)
  s.buffer = buf; s.loop = true; s.playbackRate.value = BGM_TONE.rate; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(BGM.vol, t + fade); s.connect(g); g.connect(bgmBus(A)); s.start();   // (J2: the true master, so EFFECTS VOLUME leaves the music alone)
  if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0.0001, t + BGM.fade); old.s.stop(t + BGM.fade + 0.05); }
  BGM.now = { key, s, g };
}
// each world frame (main.js)
function bgmTick(w) {
  const A = SFX.audio(); if (!A) return;
  const key = bgmWant(w); if (!key || key === BGM.cur || performance.now() < (BGM.failed[key] || 0)) return;
  BGM.cur = key; const gen = ++BGM.gen;
  bgmLoad(A, key).then(buf => { if (gen === BGM.gen) bgmStart(A, key, buf); }).catch(() => { delete BGM.buf[key]; BGM.failed[key] = performance.now() + BGM.retry; if (gen === BGM.gen) BGM.cur = BGM.now ? BGM.now.key : null; });
}

// MUSIC READY BEFORE YOU ARRIVE (2026-11-27, the user: "starting the game starts with silence and slowly gets up to normal
// level"). The tracks used to be fetched and decoded only when you first stepped into the world, so the first seconds were
// silent while they loaded, then the track faded in. Now every track is fetched and decoded in the background as soon as the
// sound is running (on the title or the hub), the home and town music first, so the first music of a sitting starts at once
// and comes in over BGM.fadeFirst (0.35 s).
(function bgmPreload() {
  const A = typeof SFX !== 'undefined' && SFX.audio(); if (!A) { setTimeout(bgmPreload, 400); return; }
  const order = ['home', 'town', ...BGM.zones]; let i = 0;
  const next = () => { if (i >= order.length) return; const k = order[i++]; bgmLoad(A, k).catch(() => { delete BGM.buf[k]; }).finally(next); };
  next();
})();

;
// ==== js/vehicles.js ====
'use strict';
// VEHICLES: unlocked on the Farm Board's VEHICLES tab and driven in the Wilds (never in a town, a house, a black hole or a
// rift) at three times your speed, facing up, down, left or right, and crashing if you hit something flat out. 9 (or the car chip over the menu pills) gets in and out; while you drive you can't
// fight, and driving into a town parks it. Each model has paint jobs (rows of the 8-direction sheet) and a tint on top,
// both chosen on the board.
// pr.garage = { owned: { id: true }, cur: id, paint: { id: n }, tint: { id: n } }
const VEH = { speed: 2.2, price: 500000, smash: { fast: 0.45 }, crash: { fast: 0.85, dead: 0.15, stun: 650, bounce: 8, shake: 4, anims: [5, 4] }, drive: { accel: 8, coast: 9, brake: 14, turn: 30, turnSlow: 40, grip: 80, gripFast: 80, minMul: 0.12 }, shield: { mul: 5, regen: 0.06, wait: 3000 }, key: 'Digit9', sheet: 'assets/vehicles8.png', tints: 8, foot: 6, chip: { x: 6, y: VH - 178, w: 104, h: 16 } };
// EIGHT DIRECTIONS: the user's Gemini sheet (tools/build_vehicles8.py -> assets/vehicles8.png, window.VEHICLE8): each
// vehicle has five views [down, down-left, right, up-right, up] (as Gemini drew them); the other three are mirrors. A heading (vDir) runs clockwise
// from right: 0 right, 1 down-right, 2 down, 3 down-left, 4 left, 5 up-left, 6 up, 7 up-right.
const VEH_SIDE_LEFT = new Set([0, 1, 2, 3, 4, 5]);   // sheet rows whose side view (view 2) is drawn facing left: Pickup x3, Cargo Truck x2, Hauler
const VEH_VIEW = [[2, false], [1, true], [0, false], [1, false], [2, true], [3, true], [4, false], [3, false]];   // vDir -> [view, mirrored]
const VEH_DIRVEC = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
// paints: row = the vehicle's row in the sheet
const VEHICLE_ALL = [
  { id: 'pickup', name: 'Pickup', price: VEH.price, desc: 'A sturdy little truck for the open road', paints: [{ name: 'Teal', row: 0 }, { name: 'Slate', row: 1 }, { name: 'Snow', row: 2 }] },
  { id: 'bubble', name: 'Bubble Car', price: VEH.price, desc: 'Round, quick and very shiny', paints: [{ name: 'Sky', row: 7 }, { name: 'Aqua', row: 8 }, { name: 'Cream', row: 9 }] },
  { id: 'cargo', name: 'Cargo Truck', price: VEH.price, desc: 'Room in the back for every card you find', paints: [{ name: 'Peach Roof', row: 3 }, { name: 'Frost Roof', row: 4 }] },
  { id: 'hauler', name: 'Hauler', price: VEH.price, desc: 'Built for the long haul to the end of the world', paints: [{ name: 'Night Roof', row: 5 }] },
  { id: 'ice', name: 'Ice Truck', price: VEH.price, desc: 'Chains on the wheels for the Frozen Abyss', paints: [{ name: 'Steel', row: 6 }] },
];
// PICKUP ONLY (2026-11-20, the user: "only pick up in vehicle tab"): the VEHICLES tab sells and lists just the Pickup. The
// other models stay in VEHICLE_ALL so a friend's older game can still draw theirs; a save that bought one of them gets the
// Pickup in its place (same price, so nothing is lost), with that car's tint carried over.
const VEHICLE_MODELS = VEHICLE_ALL.filter(v => v.id === 'pickup');
const vehModel = id => VEHICLE_ALL.find(v => v.id === id);
const garageOf = pr => {
  const G = pr.garage || (pr.garage = { owned: {}, cur: null, paint: {}, tint: {} }); G.owned = G.owned || {}; G.paint = G.paint || {}; G.tint = G.tint || {};
  const old = Object.keys(G.owned).filter(id => G.owned[id] && !VEHICLE_MODELS.some(v => v.id === id));
  if (old.length) { const P = VEHICLE_MODELS[0].id; if (!G.owned[P] && G.tint[P] == null && G.tint[old[0]]) G.tint[P] = G.tint[old[0]]; G.owned[P] = true; for (const id of old) delete G.owned[id]; }
  if (G.cur && !G.owned[G.cur]) G.cur = G.owned[VEHICLE_MODELS[0].id] ? VEHICLE_MODELS[0].id : null;
  return G;
};   // (an older or partial garage gets its missing tables)
// TINT: a real repaint, not a filter. The body paint (the sprite's main colour, found by hue, or the greys of a white or
// slate car) is recoloured to the tint's hue, each pixel keeping its own light and shade; glass, tyres, lights and outlines
// are left alone. Made once per frame and tint, then kept (VEH_PAINTED).
const VEH_TINT_HUE = [null, 0, 28, 52, 120, 175, 215, 285];   // none, red, orange, gold, green, teal, blue, violet
const vehTintCss = i => i ? `hsl(${VEH_TINT_HUE[i]},70%,52%)` : '#9aa4b8';
const VEH_PAINTED = {};
// (rgb2hsl / hsl2rgb come from style.js: a second copy here used to override them for the whole game)
function vehPainted(im, r, tint) {
  const key = r.join(',') + ':' + tint; if (VEH_PAINTED[key]) return VEH_PAINTED[key];
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data, hues = new Array(36).fill(0); let grey = 0, coloured = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const [h, s2, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (l < 0.18 || l > 0.97) continue; if (s2 > 0.22) { hues[Math.floor(h / 10) % 36]++; coloured++; } else grey++; }
  const main = hues.indexOf(Math.max(...hues)) * 10 + 5, greyCar = grey > coloured, T = VEH_TINT_HUE[tint];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue; const [h, s2, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (l < 0.18 || l > 0.97) continue;   // (outlines, tyres, highlights stay)
    const body = greyCar ? !(s2 > 0.3 && h > 190 && h < 255 && l < 0.6) : s2 > 0.22 && Math.abs(((h - main + 540) % 360) - 180) < 32; if (!body) continue;
    const [nr, ng, nb] = hsl2rgb(T, greyCar ? 0.5 : Math.max(0.45, s2), greyCar ? 0.2 + l * 0.65 : l); d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
  }
  g.putImageData(D, 0, 0); return (VEH_PAINTED[key] = c);
}
// FOUR WAYS ONLY (2026-11-20, the user: "only use up, down, left, right for car direction no inbetween"): a car faces and
// drives right, down, left or up (vDir 0, 2, 4, 6); the in-between views of the sheet are no longer used.
const vehDirOf = (mx, my) => ((Math.round(Math.atan2(my, mx) / (Math.PI / 2)) * 2) % 8 + 8) % 8;
// a stick or two keys held at once: keep to one axis. The stronger axis wins; on a tie (two keys) the car keeps going the way
// it already faces if that is one of them, else it takes the newly pressed side way
function vehAxis(mx, my, ang) {
  const ax = Math.abs(mx), ay = Math.abs(my);
  if (ax > ay + 0.15) return [Math.sign(mx), 0];
  if (ay > ax + 0.15) return [0, Math.sign(my)];
  const hx = Math.round(Math.cos(ang)), hy = Math.round(Math.sin(ang));
  if (hx && Math.sign(mx) === hx) return [hx, 0];
  if (hy && Math.sign(my) === hy) return [0, hy];
  return ax >= ay ? [Math.sign(mx), 0] : [0, Math.sign(my)];
}
// any older in-between heading (a car parked before the four-way change, a friend's older game) shows as a straight one
const vehDir4 = dir => { const d = ((dir | 0) % 8 + 8) % 8; return d & 1 ? (d + 1) % 8 : d; };
// draw a vehicle heading dir (0-7) with its bottom centre at (x, y); it bobs as it moves
function drawVehicleSprite(V, paint, tint, dir, moving, x, y, now, scale = 1, rot = 0) {
  const im = img(VEH.sheet), S = window.VEHICLE8; if (!im || !im.complete || !S) return;
  const P = V.paints[Math.min(paint || 0, V.paints.length - 1)], [view, flip0] = VEH_VIEW[vehDir4(dir)], r = S.frames[(S.rows[P.row] || [])[view]]; if (!r) return;
  // (2026-11-20, the user: "car is backwards": the sheet's side view faces LEFT for the Pickup, Cargo Truck and Hauler rows and
  // right for the Ice Truck and Bubble Cars, so the left-facing ones are turned round)
  const flip = view === 2 && VEH_SIDE_LEFT.has(P.row) ? !flip0 : flip0;
  const w = r[2] * scale, h = r[3] * scale, bob = moving ? (Math.floor(now / (moving === true ? 140 : moving)) % 2) * scale : 0;   // (moving: true, or the bob period in ms)
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y - bob)); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  if (tint) ctx.drawImage(vehPainted(im, r, tint), 0, 0, r[2], r[3], Math.round(-w / 2), Math.round(-h), w, h);
  else ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(-w / 2), Math.round(-h), w, h); ctx.restore();
}
// the hero at the wheel (drawActor hands the player over while driving)
const VEH_SWAY = { k: 0.2, max: 0.06, ease: 7 }, VEH_BOB = { slow: 300, fast: 140 };
function drawDrivenVehicle(a, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return; const G = garageOf(pr), V = vehModel(a.driving); if (!V) return;
  // moving: the car steps the hero's x/y directly (vx/vy stay 0), so it is judged from the throttle, or for someone else's car
  // (online co-op: no throttle sent) from how far it moved since the last frame
  const L = a.vDrawnAt, stepped = L ? Math.hypot(a.x - L.x, a.y - L.y) : 0; a.vDrawnAt = { x: a.x, y: a.y };
  const moving = a.vThrottle != null ? a.vThrottle > 0.05 : stepped > 0.3 || Math.hypot(a.vx || 0, a.vy || 0) > 5, th = a.vThrottle != null ? a.vThrottle : moving ? 1 : 0;
  // (2026-11-06: the body bounces slower and the dust behind thins out at a crawl; quicker and fuller at full speed)
  const bobMs = moving ? Math.round(VEH_BOB.slow + (VEH_BOB.fast - VEH_BOB.slow) * th) : 0;
  const dustRgb = moving && typeof vehGround === 'function' ? vehGround(window.GAME && GAME.world, a.x).dustRgb : '220,210,190';
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  const shake = a.vStun > 0 ? Math.sin(now / 30) * 0.08 * (a.vStun / VEH.crash.stun) : 0;   // rattled after a crash
  // SWAY (2026-11-06): the body leans a touch on a sharp turn (with the drift) and rocks back level as it straightens; eased,
  // at most VEH_SWAY.max radians, so it reads as soft springs, not a tumble.
  const sec = Math.min(50, now - (a.vSwayAt || now)) / 1000, want = clamp(-(a.vDrift || 0) * VEH_SWAY.k, -VEH_SWAY.max, VEH_SWAY.max); a.vSwayAt = now;
  a.vSway = (a.vSway || 0) + (want - (a.vSway || 0)) * (1 - Math.exp(-VEH_SWAY.ease * sec));
  const look = a.vLook || [G.paint[V.id], G.tint[V.id]];   // (someone else's car keeps their own paint: online co-op, net.js)
  drawVehicleSprite(V, look[0], look[1], a.vDir ?? 2, bobMs, a.x, a.y + VEH.foot, now, 1, shake);   // (no sway tilt: rotating pixel art by a hair smudged it, 2026-11-08)
  if (window.GAME) drawVehShieldBar(a.x, a.y - 44, vehShield(GAME, a), now);
  if (a.vStun > 0) for (let i = 0; i < 3; i++) { const k = ((now / 500) + i / 3) % 1; ctx.fillStyle = `rgba(90,86,80,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(a.x + (i - 1) * 8, a.y - 22 - k * 18, 3 + k * 4, 0, Math.PI * 2); ctx.fill(); }   // smoke from the bonnet
  if (moving) for (let i = 0; i < 2; i++) { const k = ((now / 260) + i * 0.5) % 1; ctx.fillStyle = `rgba(${dustRgb},${0.45 * (1 - k) * (0.25 + 0.75 * th)})`; ctx.beginPath(); ctx.arc(a.x - VEH_DIRVEC[a.vDir ?? 2][0] * 24 * (1 + k * 0.4), a.y - 2 - VEH_DIRVEC[a.vDir ?? 2][1] * 12 - k * 6, (2 + k * 3) * (0.6 + 0.4 * th), 0, Math.PI * 2); ctx.fill(); }   // a puff of dust behind
}
// THE CRASH EFFECT: Zenonia's own, from the battle effects: the explosion cloud (anim 5) with the CRASH! word over it (anim 4)
function vehCrashFx(w, x, y) { const B = D.fx.battle; for (const k of VEH.crash.anims) { const seq = B.anims[k]; w.fx.push({ bank: B, seq, x, y, t: 0, dur: seq.reduce((n, f) => n + f[1], 0), scale: 1 }); } }
// THE CAR'S SHIELD: while you drive, every blow lands on the car, never on you: a big shield (five times your max HP) that
// refills after 3 s without a hit. Break it and the car explodes (CRASH!): you're thrown out, back on foot and open to
// blows again, and the car turns up again by your house, mended. game.vehShield = { hp, max, hitAt, broken }
function vehShield(game, p) { const max = Math.round((p.maxHp || 100) * VEH.shield.mul), S = p.coop2 ? (p.vShieldS || (p.vShieldS = { hp: max, max, hitAt: 0, broken: false })) : game.vehShield || (game.vehShield = { hp: max, max, hitAt: 0, broken: false });   /* (Player 2's car has its own: net.js) */ if (S.max !== max) { S.hp = Math.min(max, S.hp * max / S.max); S.max = max; } return S; }
function vehShieldHit(world, p, dmg) {
  const game = window.GAME; if (!game || !p.driving || world !== game.world) return dmg; const S = vehShield(game, p);
  S.hp -= dmg; S.hitAt = performance.now(); floatText(world, p.x, p.y - 34, `-${Math.round(dmg)} SHIELD`, '#8fd8ff', 8);
  if (S.hp <= 0) {   // wrecked
    vehCrashFx(world, p.x, p.y - 12); world.shake = Math.max(world.shake || 0, 10); world.flash = { t: 0, dur: 220, col: '#ffd8a0' };   // it explodes
    for (let i = 0; i < 18; i++) world.particles.push({ x: p.x + rand(-12, 12), y: p.y - rand(4, 20), vx: rand(-60, 60), vy: rand(-80, -20), t: 0, life: rand(600, 1200), col: i % 3 ? '#6a6660' : '#3a3632', size: rand(3, 6), puff: true });
    if (p.coop2) p.driving = null; else { p.driving = game.vehOn = null; game.vehPark = null; } p.vStun = 0; S.hp = S.max; S.broken = false;   // ...and the car turns up again by your house, mended
    const q = findOpen(world, p.x + 24, p.y + 14); p.x = q.x; p.y = q.y;
    game.toast('Your car exploded! It is back by your house', '#ff9a7a');
  }
  return 0;
}
function vehShieldTick(game, w, dt) {
  const p = w.player; if (!p) return; const S = vehShield(game, p);
  if (performance.now() - S.hitAt > VEH.shield.wait && S.hp < S.max) S.hp = Math.min(S.max, S.hp + S.max * VEH.shield.regen * dt / 1000);
  if (S.broken && S.hp >= S.max) { S.broken = false; game.toast('Your car is mended and ready to drive', '#8fd8ff'); }
}
function drawVehShieldBar(x, y, S, now) {
  const w = 40, k = S.max ? S.hp / S.max : 0;
  ctx.fillStyle = 'rgba(8,10,20,0.8)'; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y) - 1, w + 2, 4);
  ctx.fillStyle = S.broken ? '#ff6a5a' : now - S.hitAt < 200 ? '#ffffff' : '#8fd8ff'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w * k), 2);
}
// PARKED: your car waits beside your house (the home point's door, or Hearthvale's), facing the street; walk up and press
// Enter (or 9) to get in. Step out (9) anywhere and it stays parked right there, until a new trip puts it back by the house.
// You can drive anywhere outdoors, in towns too; never indoors, in a black hole or a rift (there it parks at the door).
const VEH_PARK = { dx: -54, dy: 26, reach: 34, dir: 3 };
const canDrive = (w, p) => !!(w && p && w.overworld && !w.interior && !w.cave && !w.rift);
// THE CAR'S HOUSE: pr.garage.at is the house the car waits by: an outpost's index, 'hv' for Hearthvale, or unset to follow
// your home point (towns.js). Chosen in the HOME menu (T), where it can be sent to any house you own.
function vehHouse(pr) {
  const at = garageOf(pr).at;
  if (at === 'hv') return null;
  if (at != null && typeof ownsTownHome === 'function' && ownsTownHome(pr, at) && OUTPOSTS[at]) return at;
  return typeof homePointOf === 'function' ? homePointOf(pr) : null;
}
function vehHomeSpot(w, pr) {
  const i = vehHouse(pr); if (w._vehHome && w._vehHomeAt === i) return w._vehHome;   // (worked out again once the car is sent elsewhere)
  const D = i != null ? OUTPOSTS[i].door : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY };
  const q = findOpen(w, D.x + VEH_PARK.dx, D.y + VEH_PARK.dy); w._vehHomeAt = i; return (w._vehHome = { x: q.x, y: q.y, dir: VEH_PARK.dir });
}
// where the car is now: where you left it in this world, or by the house
function vehParked(game, w) {
  const pr = game.profile, G = pr && garageOf(pr); if (!G || !G.cur || !G.owned[G.cur] || !w || !w.overworld || w.interior) return null;
  if (w.player && w.player.driving) return null;
  const P = game.vehPark; return P && P.w === w ? P : vehHomeSpot(w, pr);
}
function vehGetIn(game, w, p, at) {
  const G = garageOf(game.profile), S = vehShield(game, p);
  if (S.broken) { game.toast(`Your car is wrecked: mending ${Math.floor(S.hp / S.max * 100)}%`, '#ff9a7a'); return; }
  p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.driving = game.vehOn = G.cur; p.vDir = at.dir ?? 2; p.vStun = 0; p.vPrev = null; p.vSpd = 0; p.vAng = null; p.vThrottle = 0; game.vehPark = null;
  game.toast(`${vehModel(G.cur).name}: ×${VEH.speed} speed · 9 to get out · attack: horn`, '#8fd8ff');
}
function vehToggle(game, w, p) {
  const pr = game.profile, G = garageOf(pr);
  if (p.driving) { p.driving = game.vehOn = null; game.vehPark = { w, x: p.x, y: p.y, dir: p.vDir ?? 2 }; game.toast('You park and step out', '#c9c1a8'); return; }
  if (!G.cur || !G.owned[G.cur]) { game.toast('No vehicle yet: unlock one on the Farm Board (VEHICLES tab)', '#ff9a8a'); return; }
  const at = vehParked(game, w);
  if (!at || !canDrive(w, p)) { game.toast('You can only drive outdoors', '#c9c1a8'); return; }
  if (Math.hypot(at.x - p.x, at.y - p.y) > VEH_PARK.reach + 10) {   // CALL THE CAR (2026-11-06): far from it, it rolls up beside you
    const q = findOpen(w, p.x, p.y);
    for (let i = 0; i < 10; i++) w.particles.push({ x: q.x + rand(-14, 14), y: q.y + rand(-3, 3), vx: rand(-40, 40), vy: rand(-26, -6), t: 0, life: rand(300, 600), col: '#d8c8a8', size: rand(2, 4), puff: true });
    vehGetIn(game, w, p, { x: q.x, y: q.y, dir: [6, 0, 2, 4][p.dir | 0] ?? 0 });   // (facing the way you were: hero dir 0 up, 1 right, 2 down, 3 left)
    return;
  }
  vehGetIn(game, w, p, at);
}
// Enter beside the parked car (main.js)
function vehParkedInteract(game, w) {
  const p = w.player, at = vehParked(game, w); if (!p || !at || Math.hypot(at.x - p.x, at.y - p.y) > VEH_PARK.reach) return false;
  vehGetIn(game, w, p, at); return true;
}
// the parked car in the world, depth-sorted with everyone (world.js), with a prompt when you're beside it
function drawParkedCar(w, now, items) {
  const game = window.GAME; if (!game || !game.profile) return; const at = vehParked(game, w); if (!at) return;
  const p = w.player; if (Math.abs(at.x - p.x) > 420 || Math.abs(at.y - p.y) > 300) return;
  const G = garageOf(game.profile), V = vehModel(G.cur); if (!V) return;
  items.push({ y: at.y, draw: () => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(at.x, at.y + 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    drawVehicleSprite(V, G.paint[V.id], G.tint[V.id], at.dir ?? 2, false, at.x, at.y + VEH.foot, now);
    const S = vehShield(game, p);
    if (S.broken || S.hp < S.max) drawVehShieldBar(at.x, at.y - 44, S, now);
    if (S.broken) for (let i = 0; i < 3; i++) { const k = ((now / 600) + i / 3) % 1; ctx.fillStyle = `rgba(70,66,62,${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(at.x + (i - 1) * 7, at.y - 24 - k * 22, 3 + k * 5, 0, Math.PI * 2); ctx.fill(); }   // smoking wreck
    if (Math.hypot(at.x - p.x, at.y - p.y) < VEH_PARK.reach) text(S.broken ? `Wrecked · mending ${Math.floor(S.hp / S.max * 100)}%` : `Enter: Drive the ${V.name}`, at.x, at.y + 14, S.broken ? '#ff9a7a' : '#8fd8ff', 7);
  } });
}
// an analog stick's real tilt, when one is held (a gamepad's left stick, or the touch joystick): the keys it presses only give
// eight directions at full tilt, so the car reads the stick itself to steer at any angle and to go slower at part tilt
function vehStick() {
  try { const L = navigator.getGamepads ? navigator.getGamepads() : [], g = [...(L || [])].find(q => q && q.connected); if (g) { const x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) > 0.25) return { x, y }; } } catch (e) {}
  return typeof TOUCH !== 'undefined' && TOUCH.vec ? TOUCH.vec : null;
}
const vehAngDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// the car's speed follows its throttle (combat.js speedOf already gives the x3 for driving)
{ const so = speedOf; speedOf = a => { const s = so(a); return a.driving && a.vThrottle != null ? s * Math.max(VEH.drive.minMul, a.vThrottle) : s; }; }
// each world frame (main.js): the key and the chip, parking when you leave the Wilds, and no fighting at the wheel
function vehicleInput(game, w, inp) {
  const p = w.player; if (!p) return inp;
  const B = VEH.chip, show = !!p.driving;
  if (hit(VEH.key) || (show && clicked(B.x, B.y, B.w, B.h))) vehToggle(game, w, p);
  if (game.vehOn && !p.driving) p.driving = game.vehOn;   // (the hero is sometimes rebuilt: still at the wheel)
  if (p.driving && !canDrive(w, p)) { p.driving = game.vehOn = null; game.toast('You park and step out', '#c9c1a8'); }
  if (!p.driving) return inp;
  p.vFroze = w.hitStop > 0;   // (the step about to run is frozen: no crash check after it)
  // (2026-11-20, the user: "movements arnt that good it glides": TIGHT ARCADE handling: full speed in ~0.12 s, stops in ~0.11 s when you let go,
  // turns snap round (30-40 rad/s) and the grip is total, so no drift; the earlier soft-car numbers are below for the record)
  // (2026-11-07, user: hard to handle and goes too fast: top speed x3 to x2.2, accel 1.4 to 0.85 (about 1.2 s to full), turns 4.2 / 9 to 3.2 / 6.5 rad/s, grip at speed 3.4 to 6.5 so it slides far less, coasting 0.8 to 1.0)
  // HANDLING (2026-11-06): the car has its own heading (vAng), the way it is actually travelling (vVel) and a throttle (0-1).
  // Holding a direction speeds it up over about 0.7 s and turns it smoothly toward that way (slower turns at speed); letting
  // go coasts to a stop; pulling the opposite way brakes first. At speed the travel lags the heading on a sharp turn: a
  // little drift. The game moves the hero along vVel; speedOf (below) scales the car's speed by the throttle.
  return vehHandle(p, inp, vehStick());
}
// the handling itself, for any car: yours (with an analog stick, st) and, on the host, a co-op friend's (net.js netGuestCar)
function vehHandle(p, inp, st) {
  const D = VEH.drive, t = performance.now(), sec = Math.min(50, t - (p.vT || t)) / 1000; p.vT = t;
  if (p.vAng == null) { const v = VEH_DIRVEC[p.vDir ?? 2]; p.vAng = p.vVel = Math.atan2(v[1], v[0]); p.vThrottle = 0; }
  const stalled = p.vStun > 0, mx = st ? st.x : inp.mx || 0, my = st ? st.y : inp.my || 0, want = !stalled && Math.hypot(mx, my) > 0.3;   // (an analog stick steers to any angle)
  if (stalled) p.vThrottle = 0;
  else if (want) {
    const [qx, qy] = vehAxis(mx, my, p.vAng), target = Math.atan2(qy, qx), diff = vehAngDiff(target, p.vAng);
    if (Math.abs(diff) > 2.4 && p.vThrottle > 0.08) p.vThrottle = Math.max(0, p.vThrottle - D.brake * sec);   // the other way: brake first
    else {
      if (p.vThrottle <= 0.08 && Math.abs(diff) > 2.4) p.vAng = p.vVel = target;   // (from a standstill it simply turns round)
      const rate = D.turnSlow + (D.turn - D.turnSlow) * p.vThrottle; p.vAng += clamp(diff, -rate * sec, rate * sec);
      const cap = Math.min(1, Math.hypot(mx, my));   // (a stick tilted part way drives slower: gamepad, touch; keys always give 1)
      p.vThrottle = p.vThrottle > cap ? Math.max(cap, p.vThrottle - D.coast * sec) : Math.min(cap, p.vThrottle + D.accel * sec);
    }
  } else p.vThrottle = Math.max(0, p.vThrottle - D.coast * sec);
  const grip = D.grip + (D.gripFast - D.grip) * p.vThrottle; p.vVel += clamp(vehAngDiff(p.vAng, p.vVel), -grip * sec, grip * sec);
  // once a turn is all but done, settle exactly on the axis so the car never creeps along at a slant
  { const sq = Math.round(p.vAng / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(vehAngDiff(sq, p.vAng)) < 0.12) p.vAng = sq; if (Math.abs(vehAngDiff(p.vAng, p.vVel)) < 0.12) p.vVel = p.vAng; }
  p.vDrift = vehAngDiff(p.vAng, p.vVel); p.vDir = vehDirOf(Math.cos(p.vAng), Math.sin(p.vAng));   // (the sprite shows the nearest of its four views)
  const go = p.vThrottle > 0.03;
  p.vWant = go && p.vThrottle > 0.3 ? { x: Math.cos(p.vVel), y: Math.sin(p.vVel) } : null;
  return { ...inp, mx: go ? Math.cos(p.vVel) : 0, my: go ? Math.sin(p.vVel) : 0, atk: false, spell: [false, false, false], fusion: false, layer: false, dash: false, block: false };
}
// after each step (main.js): a car at full speed that stops dead has hit something: CRASH. Zenonia's own CRASH! burst goes
// off at the front (the battle effects' combo crash), smoke rolls up, the screen jolts, the car bounces back a little and stalls for a moment, rattling.
function vehicleAfter(game, w, dt) {
  const p = w.player; if (!p) return;
  vehRiders(w, p);
  if (!p.driving) { p.vPrev = null; return; }
  const prev = p.vPrev; p.vPrev = { x: p.x, y: p.y };
  if (p.vStun > 0) { p.vStun -= dt; p.vSpd = 0; return; }
  if (!prev || dt <= 0) return;
  const now = Math.hypot(p.x - prev.x, p.y - prev.y) / dt * 1000, expect = speedOf(p), was = p.vSpd || 0, T = p.vThrottle || 0;
  p.vSpd = was * 0.6 + now * 0.4;
  if (Math.abs(p.vDrift || 0) > 0.35 && T > 0.5 && Math.random() < 0.5) { const b = VEH_DIRVEC[p.vDir ?? 2]; w.particles.push({ x: p.x - b[0] * 16 + rand(-5, 5), y: p.y + rand(-2, 2), vx: rand(-15, 15), vy: rand(-14, -4), t: 0, life: 380, col: vehGround(w, p.x).dust, size: 2.6, puff: true }); }   // drift dust
  const sm = p.vWant && T > VEH.smash.fast ? vehSmash(w, p) : false;
  const headOn = Math.abs(p.vDrift || 0) < 0.5;
  if (sm === 'crash') { if (T > VEH.crash.fast && headOn) vehCrash(game, w, p); else vehBump(game, w, p); return; }   // a chest, a giant tree: CRASH flat out, else a bump
  if (sm === true) return;   // ploughed through something: no crash
  if (p.vFroze || w.hitStop > 0) { p.vSpd = was; return; }   // (a freeze-frame is not a dead stop)
  if (p.vWant && was > expect * 0.6 && now < expect * VEH.crash.dead) { if (T > VEH.crash.fast && headOn) vehCrash(game, w, p); else if (T > 0.35) vehBump(game, w, p); }
}
// RIDERS: your partner and pets climb in with you: hidden, safe, carried along; they hop out where you get out
function vehRiders(w, p) {
  for (const a of w.actors) {
    if (!a.ally || !a.owner || a.owner.kind !== 'player' || a === p) continue;   // (the owner can be an older copy of the hero, rebuilt since)
    if (p.driving) { a.riding = true; a.x = p.x; a.y = p.y; a.vx = a.vy = 0; a.invuln = Math.max(a.invuln || 0, 200); a.state = a.state === 'dead' ? a.state : 'free'; }
    else if (a.riding) { a.riding = false; const q = findOpen(w, p.x + (a.heroPartner ? -20 : 18), p.y + 10); a.x = q.x; a.y = q.y; }
  }
}
// SMASHING: at speed the car ploughs through what stands in front of it: crates, boulders, bushes, lamp posts, small trees
// and rocks burst apart (crates drop their loot as if you'd broken them). Giant trees, chests, walls, cliffs and water don't
// give: those still CRASH.
// what a car can never break: tents and huts people live in, wells, and whatever leads somewhere (a door)
const vehUnbreakable = o => (typeof TENT !== 'undefined' && TENT.banks[`${o.bank}:${o.fi}`] != null) || (typeof WELLS !== 'undefined' && o.bank === WELLS.bank) || o.door || o.portal || o.landmark;
// a smashed rock or tree often stood on map tiles marked solid under it: clear those too, or an invisible wall stays where it was
// (water never: rivers stay rivers)
function vehClearUnder(w, b) {
  const M = w.map; if (!M || !M.solid) return;
  for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T); ty++) for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) {
    if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h || inRiverAt(tx * T + 8, ty * T + 8)) continue;
    const i = ty * M.w + tx; M.solid[i] = 0; if (M.reach) M.reach[i] = 1;
  }
}
function vehSmash(w, p) {
  const v = VEH_DIRVEC[p.vDir ?? 2], R = { x: p.x + v[0] * 16 - 15, y: p.y + v[1] * 10 - 9, w: 30, h: 16 }; let hit = 0;
  for (let i = w.objects.length - 1; i >= 0; i--) {
    const o = w.objects[i], b = o.box; if (!b) continue;
    if (b.x > R.x + R.w || b.x + b.w < R.x || b.y > R.y + R.h || b.y + b.h < R.y) continue;
    if (o.chest || o.hoard || o.mimic || o.sideCache || o.edgeTree || (typeof GIANT_TREE === 'function' && GIANT_TREE(o)) || vehUnbreakable(o)) return 'crash';   // these don't give
    hit++;
    if (o.breakable) { breakCrate(w, o); continue; }
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, tree = (o.autoSolid && b.h > 14), cols = tree ? ['#3a7a34', '#5aa048', '#6a4424'] : ['#8a8478', '#5e5a50', '#b8b0a0'];
    for (let k = 0; k < 16; k++) { const an = rand(0, Math.PI * 2), sp = rand(50, 150); w.particles.push({ x: cx, y: cy, vx: Math.cos(an) * sp + v[0] * 60, vy: Math.sin(an) * sp * 0.6 - 40, t: 0, life: rand(300, 650), col: cols[k % 3], size: rand(2, 4), drag: 0.9 }); }
    w.objects.splice(i, 1); vehClearUnder(w, b);
  }
  if (hit) { w.shake = Math.max(w.shake || 0, 4); w.hitStop = Math.max(w.hitStop || 0, 40); p.vSpd = speedOf(p); if (typeof SFX !== 'undefined' && SFX.hit) SFX.hit(); }
  return hit > 0;
}
// a BUMP (anything short of a flat-out head-on hit): the car glances off. It tries to slide round the thing, sideways toward
// whichever side is open, and slows; boxed in, it just slows right down. No stall, a tiny jolt, a puff of dust.
function vehBump(game, w, p) {
  const a = p.vVel, cx = Math.cos(a), cy = Math.sin(a), px = -cy, py = cx;
  w.particles.push({ x: p.x + cx * 18, y: p.y - 6 + cy * 8, vx: -cx * 30, vy: -20, t: 0, life: 420, col: '#b8b0a0', size: 3.2, puff: true });
  w.shake = Math.max(w.shake || 0, 1.5);
  for (const sgn of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
    if (!w.blocked(p.x + cx * 8 + px * sgn * 14, p.y + cy * 8 + py * sgn * 14, p)) { p.vVel = p.vAng = a + sgn * 0.75; p.vThrottle = Math.min(p.vThrottle, 0.55); p.vPrev = null; return; }
  }
  p.vThrottle = Math.min(p.vThrottle, 0.2); p.vPrev = null;
}
function vehCrash(game, w, p) {
  const C = VEH.crash, n = Math.hypot(p.vWant.x, p.vWant.y) || 1, dx = p.vWant.x / n, dy = p.vWant.y / n, hx = p.x + dx * 20, hy = p.y - 10 + dy * 10;
  vehCrashFx(w, hx, hy);
  for (let i = 0; i < 12; i++) w.particles.push({ x: hx + rand(-6, 6), y: hy + rand(-4, 4), vx: -dx * rand(20, 70) + rand(-30, 30), vy: rand(-60, -20), t: 0, life: rand(500, 1000), col: i % 3 ? '#7a7670' : '#4a4640', size: rand(3, 5), puff: true });
  w.shake = Math.max(w.shake || 0, C.shake); w.hitStop = Math.max(w.hitStop || 0, 90);
  const back = findOpen(w, p.x - dx * C.bounce, p.y - dy * C.bounce * 0.6); p.x = back.x; p.y = back.y; p.vx = p.vy = 0;
  p.vStun = C.stun; p.vSpd = 0; p.vPrev = null; p.vThrottle = 0;
  if (typeof SFX !== 'undefined' && SFX.hit) SFX.hit(true);
}
function drawVehicleChip(game, now) {
  const w = game.world, p = w && w.player, pr = game.profile; if (!p || !pr || game.menu) return; const G = garageOf(pr);
  if (!p.driving) return;   // (to get in, walk to the car)
  const B = VEH.chip, on = true, V = vehModel(p.driving);
  ctx.fillStyle = on ? 'rgba(40,90,130,0.9)' : 'rgba(18,14,30,0.86)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#8fd8ff' : '#5a6478'; ctx.lineWidth = 0.9; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text(on ? `9: Get out · ×${VEH.speed}` : `9: Drive ${V ? V.name : ''}`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#c8d0e0', 6.5);
}

// ---- the Farm Board's VEHICLES tab (farmboard.js): the garage on the right, the chosen one's paint shop on the left
const vehRow = i => ({ x: PU_R.x + 12, y: PU_R.y + 32 + i * 45, w: PU_R.w - 24, h: 41 });
const vehPaintBtn = s => ({ x: s < 0 ? PU_L.x + 14 : PU_L.x + PU_L.w - 32, y: PU_L.y + 168, w: 18, h: 16 });
const vehTintBtn = i => ({ x: PU_L.x + 14 + i * 22.5, y: PU_L.y + 204, w: 19, h: 14 });
function vehAct(game, m) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur];
  if (!G.owned[V.id]) {
    if ((pr.gold || 0) < V.price) { game.toast(`The ${V.name} costs ${fmtG(V.price)}`, '#ff8a8a'); return; }
    pr.gold -= V.price; G.owned[V.id] = true; G.cur = V.id; game.toast(`${V.name} unlocked! Press 9 in the Wilds to drive it`, '#8fd8ff'); game.save(); return;
  }
  G.cur = V.id; game.toast(`${V.name} is ready · 9 in the Wilds to drive`, '#8fd8ff'); game.save();
  const p = game.world && game.world.player; if (p && p.driving) p.driving = V.id;
}
function vehCustom(game, m, k) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur]; if (!V || !G.owned[V.id]) return;
  const paint = d => { G.paint[V.id] = ((G.paint[V.id] || 0) + d + V.paints.length) % V.paints.length; game.save(); };
  const tint = n => { G.tint[V.id] = n; game.save(); };
  if (k.l || hit('KeyZ')) paint(-1); if (k.r || hit('KeyX')) paint(1);
  for (const s of [-1, 1]) { const B = vehPaintBtn(s); if (clicked(B.x, B.y, B.w, B.h)) paint(s); }
  if (hit('KeyC')) tint(((G.tint[V.id] || 0) + 1) % VEH.tints);
  for (let i = 0; i < VEH.tints; i++) { const B = vehTintBtn(i); if (clicked(B.x, B.y, B.w, B.h)) tint(i); }
}
function drawVehicleTab(game, m, now) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur] || VEHICLE_MODELS[0], own = !!G.owned[V.id], cx = PU_L.x + PU_L.w / 2;
  // left page: the chosen one on a stretch of road, turning to show both sides, and its paint shop
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 120 };
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const sky = ctx.createLinearGradient(0, A.y, 0, A.y + A.h); sky.addColorStop(0, '#6ab8e0'); sky.addColorStop(0.55, '#d8eeb0'); sky.addColorStop(0.56, '#5aa048'); sky.addColorStop(1, '#3a7a34'); ctx.fillStyle = sky; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.fillStyle = '#8a7a62'; ctx.fillRect(A.x, A.y + 82, A.w, 26); ctx.fillStyle = '#f0e6c0'; for (let x = A.x + ((-now / 20) % 24); x < A.x + A.w; x += 24) ctx.fillRect(x, A.y + 94, 12, 2);   // the road, rolling by
  ctx.globalAlpha = own ? 1 : 0.45; drawVehicleSprite(V, G.paint[V.id], G.tint[V.id], [2, 0, 6, 4][Math.floor(now / 1100) % 4], true, cx, A.y + 108, now, 2); ctx.globalAlpha = 1;   // (a slow turn through its four directions, at a whole 2x so the pixels stay crisp)
  ctx.restore(); ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.6, A.y + 0.6, A.w - 1.2, A.h - 1.2, 5); ctx.stroke();
  goldTitle(V.name.toUpperCase(), cx, PU_L.y + 140, 12, now); petInk(V.desc, cx, PU_L.y + 154, '#c8d0e0', 6.5, 'center', false);
  if (own) {
    const P = V.paints[(G.paint[V.id] || 0) % V.paints.length];
    for (const s of [-1, 1]) { const B = vehPaintBtn(s); ctx.fillStyle = '#2a3142'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); text(s < 0 ? '◀' : '▶', B.x + B.w / 2, B.y + B.h / 2, '#ffd860', 8); }
    petInk(`PAINT · ${P.name}`, cx, PU_L.y + 176, '#ffd27a', 8, 'center'); petInk(`${(G.paint[V.id] || 0) + 1} / ${V.paints.length}   ← → or Z / X`, cx, PU_L.y + 190, '#9aa4b8', 6.5, 'center', false);
    for (let i = 0; i < VEH.tints; i++) { const B = vehTintBtn(i), on = (G.tint[V.id] || 0) === i; ctx.fillStyle = vehTintCss(i); rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); if (!i) text('—', B.x + B.w / 2, B.y + B.h / 2, '#ffffff', 7); ctx.strokeStyle = on ? '#ffffff' : 'rgba(0,0,0,0.6)'; ctx.lineWidth = on ? 1.6 : 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke(); }
    petInk('TINT · click a colour or C', cx, PU_L.y + 228, '#9aa4b8', 6.5, 'center', false);
    popupButton({ x: cx - 70, y: PU_L.y + 240, w: 140, h: 20, label: G.cur === V.id ? 'READY TO DRIVE ✓' : 'DRIVE THIS ONE [Enter]', primary: G.cur !== V.id, col: '#8fd8ff' }, now);
  } else {
    petInk('Unlock it to paint it and drive it', cx, PU_L.y + 182, '#9aa4b8', 7, 'center', false);
    popupButton({ x: cx - 70, y: PU_L.y + 200, w: 140, h: 22, label: `UNLOCK · ${fmtG(V.price)}`, primary: (pr.gold || 0) >= V.price, col: '#ffd23f' }, now);
  }
  petInk('Tab: next page · Esc: close', cx, PU_L.y + PU_L.h - 12, '#9aa4b8', 7.5, 'center', false);
  // right page: the garage
  partnerHeading('THE GARAGE', PU_R.y + 16, now);
  VEHICLE_MODELS.forEach((V2, i) => {
    const R = vehRow(i), on = m.cur === i, has = !!G.owned[V2.id], cur = G.cur === V2.id;
    fbCard(R, on, cur ? '#8fd8ff' : has ? '#8fffb0' : '#3a4256');
    ctx.save(); ctx.beginPath(); ctx.rect(R.x + 4, R.y + 2, 74, R.h - 4); ctx.clip(); if (!has) ctx.globalAlpha = 0.5; drawVehicleSprite(V2, G.paint[V2.id], G.tint[V2.id], 0, on, R.x + 40, R.y + R.h - 1, now, 1); ctx.restore();
    petInk(V2.name, R.x + 84, R.y + 15, on ? '#ffffff' : '#e0e6f0', 9, 'left'); petInk(V2.desc, R.x + 84, R.y + 30, '#9aa4b8', 6.5, 'left', false);
    text(cur ? 'DRIVING' : has ? 'OWNED' : fmtG(V2.price), R.x + R.w - 10, R.y + 15, cur ? '#8fd8ff' : has ? '#8fffb0' : '#ffd23f', 8, 'right');
  });
  petInk(`×${VEH.speed} speed in the Wilds · 9 to get in and out`, PU_R.x + PU_R.w / 2, PU_R.y + 278 - 10, '#9aa4b8', 7, 'center', false);
}
// LOOK-AHEAD CAMERA (2026-11-06): at three times walking speed you met things before you could see them. While you drive,
// the view eases ahead the way the car is travelling, more the faster it goes (up to VEH_LOOK.x / .y at full throttle), and
// eases back to centre when you slow, stop or step out. Only for the camera on your own hero (co-op's shared view is untouched).
const VEH_LOOK = { x: 60, y: 36, ease: 1.8 };   // (2026-11-07: a little less look-ahead and a slower glide, to match the calmer car)
{
  const cf = cameraFor;
  cameraFor = (world, target) => {
    const p = world && world.player; if (!p || target !== p) return cf(world, target);
    const t = performance.now(), sec = Math.min(0.05, (t - (p.vLookT || t)) / 1000); p.vLookT = t;
    const L = p.vLookOff || (p.vLookOff = { x: 0, y: 0 }), th = p.driving ? (p.vThrottle || 0) : 0;
    const gx = th ? Math.cos(p.vVel || 0) * VEH_LOOK.x * th : 0, gy = th ? Math.sin(p.vVel || 0) * VEH_LOOK.y * th : 0, k = 1 - Math.exp(-VEH_LOOK.ease * sec);
    L.x += (gx - L.x) * k; L.y += (gy - L.y) * k;
    if (!p.driving && Math.abs(L.x) < 0.3 && Math.abs(L.y) < 0.3) { L.x = L.y = 0; return cf(world, target); }
    return cf(world, { x: p.x + L.x, y: p.y + L.y });
  };
}
// HEADLIGHTS (2026-11-06): after dark (daynight.js nightK) the car throws two soft warm beams ahead the way it faces, and its
// lamps glow; they fade in through dusk and out at dawn. Drawn over the night veil as gentle added light, so they show in
// photos too. Only outdoors (the night veil is too).
const VEH_LIGHT = { len: 92, spread: 0.2, gap: 7, beam: 0.22, lamp: 0.55 };
// TAIL LIGHTS (2026-11-06): two small red lamps at the back. They glow brighter while the car slows (letting go or braking),
// faintly at night the rest of the time; in daylight they only show while slowing. Easing in and out, never flashing.
const VEH_TAIL = { gap: 6, back: 14, night: 0.3, brake: 0.6, r: 4, ease: 8 };
function drawTailLights(w, cam, p, k, Z, dx, dy, px, py) {
  const T = p.vThrottle || 0, slowing = T < (p.vTailT ?? T) - 0.0005 && T > 0.02 ? 1 : 0; p.vTailT = T;
  const t = performance.now(), sec = Math.min(50, t - (p.vTailAt || t)) / 1000; p.vTailAt = t;
  p.vTailB = (p.vTailB || 0) + (slowing - (p.vTailB || 0)) * (1 - Math.exp(-VEH_TAIL.ease * sec));
  const al = VEH_TAIL.night * k + VEH_TAIL.brake * p.vTailB; if (al < 0.02 || dy > 0.4) return;   // (facing you, the back is hidden)
  const bx = (p.x - dx * VEH_TAIL.back - cam.x) * Z, by = (p.y - 6 - dy * 8 - cam.y) * Z, R = VEH_TAIL.r * Z / 1.5;
  for (const s of [-1, 1]) {
    const ox = bx + px * s * VEH_TAIL.gap * Z / 1.5, oy = by + py * s * VEH_TAIL.gap * Z / 1.5, rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, R);
    rg.addColorStop(0, `rgba(255,90,80,${Math.min(0.85, al)})`); rg.addColorStop(1, 'rgba(255,60,60,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.fill();
  }
}
// every car on screen gets its lights: yours, and a friend's in co-op (their throttle isn't sent, so their tail lights only
// glow at night, without the brake glow)
function drawHeadlights(w, cam, now) {
  if (!w || w.interior || w.cave || !window.GAME || !GAME.profile) return;
  const k = nightK(GAME.profile);
  for (const a of w.actors || []) if (a && a.kind === 'player' && a.driving && !a.dead && !a.away) drawCarLights(w, cam, a, k);
  if (w.player && w.player.driving && !(w.actors || []).includes(w.player)) drawCarLights(w, cam, w.player, k);
}
function drawCarLights(w, cam, p, k) {
  const Z = w.zoom || ZOOM, L = VEH_LIGHT, a = p.vAng ?? Math.atan2(VEH_DIRVEC[p.vDir ?? 2][1], VEH_DIRVEC[p.vDir ?? 2][0]);
  let dx = Math.cos(a), dy = Math.sin(a) * 0.62; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;   // (the ground is seen at a slant)
  const px = -dy, py = dx, fx = (p.x + dx * 15 - cam.x) * Z, fy = (p.y - 7 + dy * 9 - cam.y) * Z;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  drawTailLights(w, cam, p, k, Z, dx, dy, px, py);
  if (k <= 0.05) { ctx.restore(); return; }
  for (const s of [-1, 1]) {
    const ox = fx + px * s * L.gap * Z / 1.5, oy = fy + py * s * L.gap * Z / 1.5, len = L.len * Z / 1.5, wid = len * L.spread;
    const ex = ox + dx * len, ey = oy + dy * len, g = ctx.createLinearGradient(ox, oy, ex, ey);
    g.addColorStop(0, `rgba(255,236,190,${L.beam * k})`); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex + px * wid, ey + py * wid); ctx.lineTo(ex - px * wid, ey - py * wid); ctx.closePath(); ctx.fill();
    const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 5); rg.addColorStop(0, `rgba(255,248,220,${L.lamp * k})`); rg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
{
  const dn = drawDayNight;
  drawDayNight = (w, cam, now) => { const r = dn(w, cam, now); try { drawHeadlights(w, cam, now); } catch (e) {} return r; };
}
// (the engine hum and the get-in / get-out chimes live in vehsound.js, loaded after main.js)
// TYRE TRACKS (2026-11-06): while you drive, the back wheels leave faint marks on the ground that fade over a few seconds.
// Recorded after each step (a pair every 9 px of travel); drawn with the footstep dust (world.js drawDust), on the ground under
// trees and everyone. The newest VEH_TRACK.max are kept per world.
const VEH_TRACK = { step: 9, life: 5000, max: 260, alpha: 0.28, wheel: 6 };
// THE GROUND (2026-11-07): tracks and dust take the colour of where you drive. Snow in the Frozen Abyss (zone 3) keeps deeper,
// blue-grey ruts a little longer and throws up white powder; the Sunscorch Desert's sand (zone 4) leaves tan tracks and gold
// dust. Everywhere else: brown tracks and pale dust. Outdoors only (towns use the default).
const VEH_GROUND = {
  base:   { track: '58,46,32',   alpha: 0.28, life: 5000, dust: '#d8c8a8', dustRgb: '220,210,190' },
  3:      { track: '96,116,150', alpha: 0.36, life: 8000, dust: '#f4f8ff', dustRgb: '244,248,255' },
  4:      { track: '150,108,58', alpha: 0.32, life: 6000, dust: '#ecd09a', dustRgb: '236,208,154' },
};
function vehGround(w, x) {
  if (!w || !w.overworld || w.interior || (typeof inTown === 'function' && inTown(x))) return VEH_GROUND.base;
  const R = typeof regionAt === 'function' ? regionAt(x) : null;
  return (R && VEH_GROUND[R.zone]) || VEH_GROUND.base;
}
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt), p = w && w.player;
    if (p && p.driving && (p.vThrottle || 0) > 0.15 && !w.interior) {
      const L = p.vTrackAt;
      if (!L || Math.hypot(p.x - L.x, p.y - L.y) >= VEH_TRACK.step) {
        p.vTrackAt = { x: p.x, y: p.y };
        const a = p.vVel || 0, cx = Math.cos(a), cy = Math.sin(a) * 0.62, n = Math.hypot(cx, cy) || 1, bx = p.x - cx / n * 12, by = p.y + 1 - cy / n * 7, t = performance.now();
        const T = w.vTracks || (w.vTracks = []);
        for (const s of [-1, 1]) { const mx = bx - cy / n * s * VEH_TRACK.wheel, my = by + cx / n * s * VEH_TRACK.wheel * 0.62; if (typeof inRiverAt === 'function' && inRiverAt(mx, my)) continue; T.push({ x: mx, y: my, a: Math.atan2(cy, cx), t, g: vehGround(w, mx) }); }   // (none on water: bridges)
        if (T.length > VEH_TRACK.max) T.splice(0, T.length - VEH_TRACK.max);
      }
    } else if (p) p.vTrackAt = null;
    return r;
  };
  const dd = drawDust;
  drawDust = (world, now) => {
    const T = world && world.vTracks;
    if (T && T.length) {
      const t = performance.now(); let drop = 0;
      for (const m of T) {
        const g = m.g || VEH_GROUND.base, k = 1 - (t - m.t) / g.life; if (k <= 0) { if (t - m.t > VEH_GROUND[3].life) drop++; continue; }
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); ctx.fillStyle = `rgba(${g.track},${g.alpha * k})`; ctx.fillRect(-2.5, -0.9, 5, 1.8); ctx.restore();
      }
      if (drop) T.splice(0, drop);   // (marks are in age order; only those older than the longest life are dropped, so snow ruts keep theirs)
    }
    return dd(world, now);
  };
}
// EXHAUST PUFFS (2026-11-06): small, soft, pale puffs from the back of the car that drift up and fade: a little run of them
// as you pull away (the throttle climbing from low), and now and then one while the engine idles. Not when the car faces
// you (its back is hidden). VEH_PUFF.idle ms between idle puffs, .go between pull-away puffs.
const VEH_PUFF = { idle: 1100, go: 120, upTo: 0.6, life: 700, size: 2.4, col: '#e8e4dc' };
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt), p = w && w.player;
    if (p && p.driving && !w.interior && !(p.vStun > 0)) {
      const T = p.vThrottle || 0, rising = T > (p.vPuffT ?? T) + 0.0005, t = performance.now(); p.vPuffT = T;
      const gap = rising && T < VEH_PUFF.upTo ? VEH_PUFF.go : T < 0.03 ? VEH_PUFF.idle : 0;
      if (gap && t - (p.vPuffAt || 0) >= gap) {
        p.vPuffAt = t;
        const a = p.vAng ?? 0, cx = Math.cos(a), cy = Math.sin(a) * 0.62, n = Math.hypot(cx, cy) || 1;
        if (cy / n <= 0.4) w.particles.push({ x: p.x - cx / n * 17 + rand(-1.5, 1.5), y: p.y - 4 - cy / n * 8, vx: -cx / n * 10 + rand(-4, 4), vy: rand(-16, -9), t: 0, life: VEH_PUFF.life * rand(0.8, 1.2), col: VEH_PUFF.col, size: VEH_PUFF.size * rand(0.85, 1.2), puff: true });
      }
    } else if (p) p.vPuffT = null;
    return r;
  };
}

;
// ==== js/coop.js ====
'use strict';
// CO-OP (local, step 1 toward online co-op): a second hero on the same keyboard, fighting beside you outdoors and in black
// holes and rifts. = brings Player 2 in or sends them home. P2 is a copy of your hero (same class, cards and gear; nothing
// of theirs is saved), moves with the arrow keys and has its own HUD. The camera keeps you both in view; if P2 falls far
// behind they're pulled along, and if they fall they're back on their feet beside you a few seconds later. P2 waits outside
// houses and doors and rejoins when you come back out. Kills, EXP and loot all go to your save.
// While P2 plays, Player 1 keeps WASD (the arrows belong to P2).
const COOP = { key: 'Equal', leash: 260, pull: 520, revive: 4000 };
let COOP1_MAP = null;   // (made on first use: SOLO lives in main.js, which loads last)
const coop1Map = () => COOP1_MAP || (COOP1_MAP = Object.assign({}, SOLO, { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], dash: ['ShiftLeft', 'KeyK'] }));
const COOP2 = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['Slash', 'Numpad0'],
  spell: [['Comma', 'Numpad1'], ['Period', 'Numpad2'], ['Semicolon', 'Numpad3']], fusion: [], fsel: [], dash: ['ShiftRight', 'NumpadDecimal'], block: ['BracketLeft'], layer: ['BracketRight', 'NumpadEnter'],
  labels: [',', '.', ';', '\\', 'RShift', ']', '['] };
const coopOn = game => !!(game && game.coop);
const coopActor = w => w && w.actors.find(a => a.coop2 && !a.netGid && !a.remove);   // (online friends are net.js's)
const coopHere = w => !!(w && !w.interior && (w.overworld || w.cave || w.rift));
function coopToggle(game, w) {
  if (game.coop) { const a = coopActor(w); if (a) a.remove = true; game.coop = null; game.toast('Player 2 heads home', '#c9c1a8'); return; }
  const prof = JSON.parse(JSON.stringify(game.profile)); prof.look = Object.assign({}, prof.look, { name: 'Player 2' });
  game.coop = { profile: prof }; game.toast('Player 2 joins! Arrows move · / attack · , . ; spells · Right Shift dash · ] Layer', '#8fd8ff');
  coopSpawn(game, w);
}
function coopSpawn(game, w) {
  if (!coopOn(game) || !coopHere(w) || coopActor(w) || !w.player) return null;
  const p = w.player, q = findOpen(w, p.x + 24, p.y + 6), a = makePlayerActor(game.coop.profile, p.team, q.x, q.y);
  Object.assign(a, { coop2: true, pvp: 1, marker: '#4ea8ff', label: 'Player 2' }); a.dir = p.dir; w.actors.push(a); return a;
}
// each world frame (main.js): bring P2 into this world, keep them close, stand them back up after a fall, read their pad
function coopInput(game, w, safe, dt) {
  if (hit(COOP.key) && !(game.net && game.net.role === 'host')) coopToggle(game, w);   // (not while hosting online)
  if (!coopOn(game)) return null;
  const a = coopActor(w) || coopSpawn(game, w); if (!a) return null;
  const p = w.player, d = Math.hypot(a.x - p.x, a.y - p.y);
  if (a.dead || a.hp <= 0) {
    a.coopDown = (a.coopDown || 0) + dt;
    if (a.coopDown >= COOP.revive) { const q = findOpen(w, p.x + 20, p.y + 8); Object.assign(a, { x: q.x, y: q.y, dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true); game.toast('Player 2 is back on their feet', '#8fd8ff'); }
    return NO_INPUT;
  }
  if (d > COOP.pull) { const q = findOpen(w, p.x + 20, p.y + 8); a.x = q.x; a.y = q.y; a.vx = a.vy = 0; }   // left far behind: pulled along
  const inp = readPad(COOP2);
  if (d > COOP.leash) { const dx = a.x - p.x, dy = a.y - p.y; if (Math.sign(inp.mx) === Math.sign(dx)) inp.mx = 0; if (Math.sign(inp.my) === Math.sign(dy)) inp.my = 0; }   // can't wander off screen
  return safe ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp;
}
// the camera between you both
const coopCamTarget = w => { const a = coopActor(w), p = w.player; return a && !a.dead ? { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 } : p; };
function drawCoopHud(game, w, now) {
  const a = coopActor(w); if (!a) return;
  drawHUD(a, 1, now, `Player 2 · ${className(a.cls)}`);
  if (a.dead || a.hp <= 0) text(`Player 2 is down · back in ${Math.ceil((COOP.revive - (a.coopDown || 0)) / 1000)}s`, VW - 90, 76, '#ff9a8a', 7);
  else text('P2: arrows · / attack · , . ; spells · ] Layer · = leave', VW - 8, 76, 'rgba(200,220,255,0.7)', 6, 'right');
}

;
// ==== js/net.js ====
'use strict';
// ONLINE CO-OP: up to four players (the host and three friends). On the public game server (the website and the phone app,
// settings.js srvBase) friends meet from anywhere; on this PC's own server (tools/serve.py relays the messages; start it with
// --lan so the other computers can reach it) friends join from the same home network (H6, 2026-11-27: the words say so). The HOST's game
// runs the world; each GUEST sees it and sends only their keys.
//   HOST   Hub > ONLINE CO-OP > Host: a 4-letter room code. Each friend who joins walks in as Player 2, 3 or 4, driven by the
//          keys they send. Every 60 ms the host sends one SNAPSHOT of everyone near any of the heroes.
//   GUEST  Hub > ONLINE CO-OP > Join + the code: the page reloads into the host's world (same seed, passed in the address,
//          so the guest's own saved world is untouched), then draws the snapshots, smoothing between them, with the camera
//          on their own hero. Their own rewards, gear and cards are saved on their side (never the host's world). Tab: inventory, X: log, Esc leaves.
// REWARDS: every kill counts for everyone there: each guest's game works out its own EXP and moves its own quests, daily
// contracts, story chapter and journey along (with their own rewards); kill gold is shared and loot goes to whoever walks over
// it. Each guest's share rides in every snapshot (numbered, resent until that guest says it has it) and lands in the GUEST'S
// OWN save on their computer.
const NET = { send: 60, poll: 50, hello: 400, inSend: 50, lerp: 0.35, near: { x: 520, y: 340 }, hostEvery: 2000, gone: 5000, stale: 8000, obEvery: 500, maxGuests: 3 };   // (gone: a guest silent this long has left; stale: a host silent this long is not responding)   // (hostEvery: the host's full profile, for drawing their hero, goes out only this often)
// (2026-12-08, invasion audit: every call now gives up after a while, so one request lost when a phone swaps Wi-Fi for mobile
// data can't hold the polling (N.busy) for minutes and freeze the hunt. The frequent calls (keys, snapshots, hellos) give up
// after 8 s; the rest (opening a room, joining) wait 45 s, long enough for the free server to wake up)
const NET_TIMEOUT = { fast: 8000, slow: 45000 };
const netApi = (path, body) => {
  const ac = typeof AbortController === 'function' ? new AbortController() : null, ms = /^(in|snap|hello)\?/.test(path) ? NET_TIMEOUT.fast : NET_TIMEOUT.slow;
  const tm = ac ? setTimeout(() => ac.abort(), ms) : 0, opt = body === undefined ? {} : { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) };
  if (ac) opt.signal = ac.signal;
  return fetch(srvUrl('net/' + path), opt).then(r => r.ok ? r.json() : Promise.reject(r.status)).finally(() => clearTimeout(tm));
};
// (2026-12-08: an address in this game, built from the page's own address. In the phone app with a newer website build a <base>
// tag points relative addresses at the website, and 'index.html?join=...' would leave the app for the phone's browser)
const zchHref = rel => new URL(rel, location.href).href;
const netParams = () => new URLSearchParams(location.search);
// what the guest SEES besides heroes and monsters: loot on the ground and every spell and hit effect, with how long each lives
// (the same timers as updateEntities in combat.js, so the guest can age them between snapshots)
const NET_VIS = { drops: 0, projs: 0, bolts: 'dur', fx: 'dur', rings: 450, sparks: 260, slashes: 'impact', particles: 'life', circles: 'dur', summons: 'dur' };
const NET_VIS_MAX = { particles: 50, other: 120 };   // (per list, the newest: a huge battle can't swamp the connection; dust and sparkle matter least)
// the game's own data (sprite banks, animations: D in defs) is the same on both computers, so an effect that points into it
// travels as its path, {$d: 'fx.battle'}, instead of a copy (one spell's bank alone was 21 KB)
let NET_DATA = null;
function netDataPaths() {
  if (NET_DATA) return NET_DATA;
  NET_DATA = { byObj: new Map(), byPath: {} };
  const walk = (o, path, depth) => {
    if (!o || typeof o !== 'object' || depth > 4 || NET_DATA.byObj.has(o)) return;
    if (path) { NET_DATA.byObj.set(o, path); NET_DATA.byPath[path] = o; }
    if (Array.isArray(o) && typeof o[0] !== 'object') return;
    for (const k of Object.keys(o)) walk(o[k], path ? path + '.' + k : k, depth + 1);
  };
  walk(D, '', 0);
  for (const [name, root] of [['REGIONS', typeof REGIONS !== 'undefined' && REGIONS], ['ZONES', typeof ZONES !== 'undefined' && ZONES], ['SPECIES', typeof SPECIES !== 'undefined' && SPECIES], ['ITEMS', typeof ITEMS !== 'undefined' && ITEMS], ['MAPS', typeof MAPS !== 'undefined' && MAPS]]) if (root) walk(root, name, 1);   // (the other shared tables: a random crate points at its whole region)
  return NET_DATA;
}
// the guest's own HUD: what their bars and spell slots read from their hero, which only the host's game keeps up to date
const NET_ME = ['cds', 'shield', 'combo', 'comboT', 'lastCombo', 'fusionUsed', 'dashCd', 'dashCdMax', 'blockT', 'blockHeld', 'blockFlash', 'layerCd', 'layerCdMax', 'layerSel', 'selReq', 'exhausted', 'sup', 'coopDown', 'chainN', 'chainSlot', 'chainLeft'];   // (chainN/Slot/Left: a friend's card chain, for their slot chips: cardchain.js)
let NET_ID = 0;
const netIdOf = a => a.netId || (a.netId = ++NET_ID);

// ---- WORLD RECIPES: caves, rifts, towers and raids are built from a fixed map (mapWorld) or the black hole (makeVoidWorld), plus
// tints on the ground. Every world built is labelled with how, so a guest's game can build the very same ground when the host goes in.
{
  const mw = mapWorld, vw = makeVoidWorld, tc = tintCanvas;
  const tagBase = w => { for (const o of w.objects || []) if (o.region == null) o.netBase = true; return w; };   // (same on both computers: net.js object sync)
  mapWorld = (key, bounds) => { const w = tagBase(mw(key, bounds)); w.netRecipe = { f: 'map', k: key, b: bounds || null }; return w; };
  makeVoidWorld = () => { const w = tagBase(vw()); w.netRecipe = { f: 'void' }; return w; };
  tintCanvas = (src, col) => { const c = tc(src, col); c.netTints = ((src && src.netTints) || []).concat([col]); return c; };
}
// can friends be in this world with the host? Anywhere their game can build the same ground: out of doors, black holes, rifts,
// towers, raids, and indoors too (houses, shops, your home and its rooms). Worlds built some other way (the training arena) are not.
const netShareable = w => !!w && (w.overworld || !!w.netRecipe);
function netWorldTag(game, w) {
  const N = game.net; if (N.wObj !== w) { N.wObj = w; N.wid = (N.wid || 0) + 1; }
  return { id: N.wid, r: w.overworld ? { f: 'ow' } : w.netRecipe, tints: (w.bg && w.bg.netTints) || [], name: w.name, cave: !!w.cave, zone: w.zone, zoom: w.zoom, interior: !!w.interior, peaceful: !!w.peaceful, home: !!w.home, hall: !!w.hall, ho: w.netHomeOf || undefined };   // (ho: a friend's home, built from their save: netsocial.js)
}

// ---- FRIENDS: each save remembers who it played with (pr.coopFriends: name, class, level, when, newest first, up to 8) and,
// for a guest, the last room it was in (pr.coopLast), so the menu can offer REJOIN for a while (rooms close after 10 idle minutes)
const NFRIEND = { keep: 8, rejoin: 15 * 60000 };
function netRemember(game, prof) {
  const pr = game.profile, name = netName(prof); if (!pr || !prof || name === netName(pr)) return;
  const L = (pr.coopFriends || []).filter(f => f.name !== name);
  L.unshift({ name, cls: prof.cls, lv: prof.lv || 1, at: Date.now() }); pr.coopFriends = L.slice(0, NFRIEND.keep);
}
const netAgo = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const netRejoinable = pr => pr && pr.coopLast && Date.now() - pr.coopLast.at < NFRIEND.rejoin ? pr.coopLast : null;

// ---- the menu (Hub > ONLINE CO-OP)
function netMenu() { return { type: 'netmenu', cur: 0, code: '', msg: '', t: 0 }; }
function updateNetMenu(game, m, dt) {
  m.t += dt;
  if (hit('Escape')) { game.closeMenu(); return; }
  const rows = netRejoinable(game.profile) ? 3 : 2;
  if (hit('ArrowUp', 'KeyW') && !m.code) m.cur = (m.cur + rows - 1) % rows;
  if (hit('ArrowDown', 'KeyS') && !m.code) m.cur = (m.cur + 1) % rows;
  for (const ch of (typeof typed !== 'undefined' ? typed : [])) if (/^[a-z]$/i.test(ch) && m.code.length < 4) { m.code += ch.toUpperCase(); m.cur = 1; m.msg = ''; }   // any letter goes into the code
  if (hit('Backspace')) { m.code = m.code.slice(0, -1); m.cur = 1; }
  let go = hit('Enter', 'NumpadEnter') ? m.cur : -1;   // (only Enter or a click confirms: J and F are letters here)
  if (clicked(VW / 2 - 110, 120, 220, 34)) go = 0;
  if (clicked(VW / 2 - 110, 170, 220, 34)) go = 1;
  if (rows === 3 && clicked(VW / 2 - 110, 220, 220, 34)) go = 2;
  if (go === 2) { m.cur = 2; m.code = netRejoinable(game.profile).room; netJoin(game, m); return; }   // REJOIN the last room
  if (go === 0) { m.cur = 0; netHost(game, m); }
  else if (go === 1) { m.cur = 1; if (m.code.length === 4) netJoin(game, m); else m.msg = m.code.length ? `${4 - m.code.length} more letter${m.code.length === 3 ? '' : 's'} to go` : 'Type the 4-letter room code from the host, then click JOIN'; }
}
function drawNetMenu(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.82)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('ONLINE CO-OP', VW / 2, 60, 18, now);
  // H6: the public server reaches friends anywhere; this PC's own server, the home network
  text(/^https:/.test(srvBase()) ? 'Up to four players, with friends anywhere' : 'Up to four players on your home network · a GAME SERVER in Settings reaches friends anywhere', VW / 2, 86, '#c9b89a', 8);
  const last = netRejoinable(game.profile), rows = [['HOST A GAME', 'Get a room code for up to three friends'], [`JOIN: ${(m.code + '____').slice(0, 4)}${m.cur === 1 && m.code.length < 4 && Math.floor(m.t / 400) % 2 ? '|' : ''}`, 'Type the host code, then click here or press Enter']];
  if (last) rows.push([`REJOIN ${last.room}`, `${last.host ? last.host + "'s room · " : ''}${netAgo(last.at)}`]);
  rows.forEach(([a, b], i) => {
    const y = 120 + i * 50, on = m.cur === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.9)' : 'rgba(40,26,17,0.85)'; rrect(ctx, VW / 2 - 110, y, 220, 34, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, 34); ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 109.5, y + 0.5, 219, 33, 6); ctx.stroke();
    text(a, VW / 2, y + 12, on ? '#ffe9a8' : '#d8d0c0', 10); text(b, VW / 2, y + 25, '#a8a0b8', 6.5);
  });
  if (m.msg) text(m.msg, VW / 2, last ? 268 : 240, '#ffb07a', 8);
  if (/^https:/.test(srvBase())) {   // (the public game server: everyone meets there, wherever they are)
    text(`Everyone meets on the game server:  ${srvHost()}`, VW / 2, 290, '#9aa4b8', 7);
    text('Friends play on the website or in the phone app, then JOIN with your code', VW / 2, 304, '#9aa4b8', 7);
  } else {
    text('The host starts the server with:  python tools/serve.py 8766 --lan', VW / 2, 290, '#9aa4b8', 7);
    text('Friends open  http://<host computer IP>:8766  and join from here', VW / 2, 304, '#9aa4b8', 7);
  }
  const F = (game.profile && game.profile.coopFriends) || [];   // PLAYED WITH, on the right
  if (F.length) { const x = VW / 2 + 128; text('PLAYED WITH', x + 58, 116, '#ffd27a', 8); F.slice(0, 6).forEach((f, i) => { text(f.name, x, 132 + i * 22, '#e8e2cf', 7.5, 'left'); text(`Lv ${f.lv} ${className(f.cls)} · ${netAgo(f.at)}`, x, 141 + i * 22, '#9aa4b8', 6, 'left'); if (f.title) text(f.title, VW - 8, 132 + i * 22, '#c88aff', 6, 'right'); }); }   // (the title they wore: netsocial.js)
  drawNetRecord(game);   // your PARTY RECORD, on the left (netsocial.js)
  text('↑↓ choose · Enter · Esc: back', VW / 2, VH - 14, '#9a917c', 7);
}

// Log > HOST CODE: the room you are hosting (or joined), who is in it, and the address your friends open
function netLogRows(game, m) {
  if (!m.addr) { m.addr = [location.host]; fetch('/net/addr').then(r => r.json()).then(a => { if (a && a.ips && a.ips.length) m.addr = a.ips.map(ip => `${ip}:${a.port}`); }).catch(() => {}); }
  const N = game.net, rows = [];
  if (N && N.role === 'host') {
    const gs = Object.values(N.guests);
    rows.push({ name: `Room code:  ${N.room}`, col: '#8fd8ff', sub: gs.length ? `${gs.length} of ${NET.maxGuests} friends in` : 'Waiting for your friends to join', right: gs.length >= NET.maxGuests ? 'FULL' : 'OPEN', rightCol: gs.length >= NET.maxGuests ? '#9be38a' : '#ffe9a8' });
    for (const G of gs) rows.push({ name: `Player ${G.slot}:  ${netName(G.prof)}`, col: NET_SLOT_COL[G.slot], sub: `Lv ${G.prof.lv || 1} · ${className(G.prof.cls)}` });
  } else if (N && N.role === 'guest') rows.push({ name: `Joined room:  ${N.room}`, col: '#8fd8ff', sub: 'You are playing in your friend\'s world · Esc leaves' });
  else rows.push({ name: 'No room open', col: '#c9b89a', sub: 'Hub > ONLINE CO-OP > HOST A GAME gives you a code' });
  if (/^https:/.test(srvBase())) rows.push({ name: `Game server:  ${srvHost()}`, col: '#e8e2cf', sub: 'Friends anywhere: the website or the phone app, then Hub > ONLINE CO-OP > JOIN' });
  else for (const a of m.addr) rows.push({ name: `Friends open:  http://${a}`, col: '#e8e2cf', sub: 'On your home network, in their browser · friends far away: Settings > GAME SERVER' });   // (H6)
  return rows;
}
const netName = pr => (pr && pr.look && pr.look.name) || 'Your friend';
const NET_SLOT_COL = { 2: '#4ea8ff', 3: '#7be38a', 4: '#ffb84a' };   // (each friend's marker and panel colour)

// ---- HOST
function netHost(game, m) {
  const pr = game.profile; m.msg = 'Opening a room…'; netDataPaths();   // (the shared-data table, built now rather than mid-fight)
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false };
    addEventListener('pagehide', () => navigator.sendBeacon(srvUrl('net/leave?room=' + r.room)));   // (closing the game closes the room, so the guests hear at once)
    game.closeMenu(); game.goTown('home'); game.toast(`Room ${r.room} is open: up to ${NET.maxGuests} friends join with this code`, '#8fd8ff');   // (outside your front door: friends can only walk in out of doors)
  }).catch(() => { m.msg = srvBase() ? `Could not open a room: ${srvHost()} did not answer · try again in a minute` : 'Could not open a room (is the game served by tools/serve.py?)'; });
}
const netGuestList = game => game.net && game.net.role === 'host' ? Object.values(game.net.guests) : [];
const netGuestActor = (w, gid) => w && w.actors.find(a => a.netGid === gid && !a.remove);
// each host world frame (main.js): learn who joined, read everyone's keys, send the world
function netHostTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host') return;
  N.pollT -= dt; N.sendT -= dt; N.helloT -= dt;
  const lost = e => { if (e === 404 && game.net === N) netRoomLost(game); };   // (the room is gone: the server restarted or it sat idle too long)
  if (N.helloT <= 0 && !N.hbusy) {   // (who is in: a new friend can arrive at any time)
    N.helloT = NET.hello; N.hbusy = true;
    netApi('hello?room=' + N.room).then(list => { if (game.net !== N) return; for (const h of list || []) if (h && h.hello && h.hello.profile && !N.guests[h.gid]) netGuestJoined(game, h.gid, h.hello.profile); }).catch(lost).finally(() => { N.hbusy = false; });
  }
  const gs = Object.values(N.guests); if (!gs.length) return;
  if (N.pollT <= 0 && !N.busy) {
    N.pollT = NET.poll; N.busy = true;
    netApi('in?room=' + N.room).then(map => {
      if (game.net !== N) return; const now = performance.now();
      for (const G of Object.values(N.guests)) {
        const list = map && map[G.gid];
        if (list === undefined) { netGuestGone(game, G.gid); continue; }   // (they left: Esc or closed the tab)
        if (list.length) G.lastIn = now; else if (now - G.lastIn > NET.gone) { netGuestGone(game, G.gid); continue; }   // (silent: crashed or lost the network)
        for (const i of list) { for (const t of i.tm || []) netTradeMsg(game, G.gid, t); for (const d of i.dm || []) netDuelMsg(game, G.gid, d); if (i.ch !== undefined) netChatHeard(game, G.gid, i.ch); if (i.fm) netFarmHelp(game, G.gid); if (i.cx) netPlayMsg(game, G.gid, i.cx); if (i.mx === undefined) continue;   // (a trade move on its own)
          G.inp = i; if (i.ack) G.rw = G.rw.filter(e => e.n > i.ack); if (i.prof) netGuestProfile(game, G.gid, i.prof); for (const k of ['atk', 'dash', 'layer', 'fsel', 'veh']) if (i[k]) G.edges[k] = true; (i.spell || []).forEach((s, j) => { if (s) G.edges['s' + j] = true; }); }
      }
    }).catch(lost).finally(() => { N.busy = false; });
  }
  netDuelTick(game, w, dt);   // a friendly duel (netduel.js)
  netBossTick(game, w, dt);   // a party boss hunt (netboss.js)
  netPetsTick(game, w, dt);   // each friend's own pets and partner (netpets.js)
  netPlayTick(game, w, dt);   // run requests, fishing, loot rolls (netplay.js)
  // (2026-12-08: one snapshot on its way at a time, so a slow upload can't pile them up and starve the polls)
  if (N.sendT <= 0 && !N.sendBusy) { N.sendT = NET.send; N.sendBusy = true; netApi('snap?room=' + N.room, netSnapshot(game, w)).catch(lost).finally(() => { N.sendBusy = false; }); }
}
// a friend is in: they get the lowest free player number (2 to 4) and walk in beside you
function netGuestJoined(game, gid, prof) {
  const N = game.net, used = new Set(Object.values(N.guests).map(G => G.slot)), slot = [2, 3, 4].find(s => !used.has(s)) || 4;
  N.guests[gid] = { gid, prof, slot, inp: { mx: 0, my: 0 }, edges: {}, rw: [], rwSeq: 0, lastIn: performance.now() };
  N.hostT = 0;   // (the next snapshot carries everyone's profiles, so the newcomer can draw the rest of you at once)
  netRemember(game, prof); game.save();   // (PLAYED WITH, in the menu)
  netPqFill(N);   // (the party's shared contracts, netquest.js)
  netSpawnGuest(game, game.world, N.guests[gid]);
  game.toast(`${netName(prof)} joined room ${N.room} as Player ${slot}!`, NET_SLOT_COL[slot]);
  game.toast(`Party of ${Object.keys(N.guests).length + 1}: monsters are tougher and drop more`, '#ffd27a');
}
function netSpawnGuest(game, w, G) {
  if (!w || !w.player || !netShareable(w) || netGuestActor(w, G.gid)) return null;
  const p = w.player, q = findOpen(w, p.x + 18 + (G.slot - 2) * 14, p.y + 6 + (G.slot - 2) * 10), a = makePlayerActor(G.prof, p.team, q.x, q.y); a.layerM = G.prof.layerM || {};   // (their own Layer skills, not every one maxed)
  Object.assign(a, { coop2: true, netGid: G.gid, pvp: 1, marker: NET_SLOT_COL[G.slot], label: `Player ${G.slot}` }); a.dir = p.dir; w.actors.push(a); return a;
}
// the rest of the party as small bars under the big panel on the right: name, level, health (red when down)
function netMiniBars(list) {
  list.forEach(({ a, name, col }, i) => {
    const x = VW - 112, y = 84 + i * 16, k = a.dead ? 0 : Math.max(0, a.hp / a.maxHp);
    ctx.fillStyle = 'rgba(20,13,8,0.8)'; rrect(ctx, x, y, 106, 13, 3); ctx.fill();
    ctx.fillStyle = hexA(col, 0.55); rrect(ctx, x + 1, y + 1, Math.max(0, 104 * k), 11, 3); ctx.fill();
    text(`${name} · Lv ${a.lv || 1}`, x + 4, y + 7, a.dead ? '#ff9a8a' : '#ffffff', 6.5, 'left'); text(a.dead ? 'DOWN' : `${Math.round(a.hp)}/${a.maxHp}`, x + 102, y + 7, a.dead ? '#ff9a8a' : '#ffffff', 6, 'right');
  });
}
// the room vanished (the server restarted, or 10 idle minutes): stop hosting and say how to start again
function netRoomLost(game) {
  const w = game.world; if (w) w.actors = w.actors.filter(x => !x.netGid);
  game.net = null;
  game.toast('Your co-op room closed (the game server restarted?) · open a new one: Hub > ONLINE CO-OP', '#ff9a8a');
}
// a friend left (Esc, closed the tab, lost the network): their hero walks off, the room stays open for them to come back
function netGuestGone(game, gid) {
  const N = game.net, G = N.guests[gid]; if (!G) return;
  for (const W of [game.world, game.outside]) if (W) { for (const a of W.actors) if (a.netGid === gid) a.remove = true; W.actors = W.actors.filter(a => a.netGid !== gid); }
  delete N.guests[gid];
  for (const T of Object.values(N.trades || {})) if (T.a === gid || T.b === gid) { delete N.trades[T.id]; if (game.menu && game.menu.type === 'ntrade' && game.menu.id === T.id) game.closeMenu(); }   // (their trades end with them)
  game.toast(`${netName(G.prof)} left · room ${N.room} stays open if they want back in`, '#8fd8ff');
}
// a friend levelled up or changed gear on their side: rebuild their hero from the new profile, where they stand
function netGuestProfile(game, gid, prof) {
  const N = game.net, w = game.world, G = N.guests[gid]; if (!G) return; G.prof = prof;
  const i = w ? w.actors.findIndex(x => x.netGid === gid && !x.remove) : -1; if (i < 0) return; const o = w.actors[i];
  const a = makePlayerActor(prof, o.team, o.x, o.y); a.layerM = prof.layerM || {};
  keepFightState(o, a);   // (mid-Layer, on cooldown or at the wheel: carries on, main.js)
  for (const b of a.sup || []) a.passives[b.k] = (a.passives[b.k] || 0) + b.v; if (a.kiSurge) kiSurgeStat(a, 2);   // (as refreshPlayer does)
  Object.assign(a, { coop2: true, netGid: gid, pvp: 1, marker: o.marker, label: o.label, netId: o.netId, coopDown: o.coopDown, vLook: o.vLook, vShieldS: o.vShieldS });
  a.hp = o.dead ? 0 : Math.max(1, Math.round(a.maxHp * o.hp / Math.max(1, o.maxHp))); a.mp = Math.min(a.maxMp, o.mp);
  w.actors[i] = a;
}
// each host world frame (main.js, before the world steps): every friend's hero is here (or walks in), stands back up after a
// fall, stays near you, and gets their keys for this frame. Returns { gid: input }.
function netGuestInputs(game, w, safe, dt) {
  const out = {}, p = w.player; if (!p) return out;
  for (const G of netGuestList(game)) {
    const a = netGuestActor(w, G.gid) || netSpawnGuest(game, w, G); if (!a) continue;
    if (a.dead || a.hp <= 0) {
      if (netReviveTick(game, w, a, dt)) { out[G.gid] = NO_INPUT; continue; }   // a friend held Enter beside them (netparty.js)
      a.coopDown = (a.coopDown || 0) + dt;
      if (a.coopDown >= COOP.revive) { const q = findOpen(w, p.x + 20, p.y + 8); Object.assign(a, { x: q.x, y: q.y, dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true); game.toast(`${a.label} is back on their feet`, a.marker); }
      out[G.gid] = NO_INPUT; continue;
    }
    // an INVADER (invasion.js) roams the whole map on their own (never pulled along or leashed), stands still while they
    // fall from the sky (invArrive) and once their invasion is over (invDone)
    if (a.invader) { if (a.invDone || a.invArrive > 0) { out[G.gid] = NO_INPUT; continue; } const i = G.inp || {}, e = G.edges; G.edges = {}; out[G.gid] = { mx: i.mx || 0, my: i.my || 0, block: !!i.block, layerHeld: !!i.lh, atk: !!e.atk, dash: !!e.dash, layer: !!e.layer, fsel: !!e.fsel, veh: false, fusion: false, spell: [!!e.s0, !!e.s1, !!e.s2] }; continue; }
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d > COOP.pull) { const q = findOpen(w, p.x + 20, p.y + 8); a.x = q.x; a.y = q.y; a.vx = a.vy = 0; }   // left far behind: pulled along
    const i = G.inp || {}, e = G.edges; G.edges = {};   // (held keys as last sent; each press used once)
    const inp = { mx: i.mx || 0, my: i.my || 0, block: !!i.block, layerHeld: !!i.lh, atk: !!e.atk, dash: !!e.dash, layer: !!e.layer, fsel: !!e.fsel, veh: !!e.veh, fusion: false, spell: [!!e.s0, !!e.s1, !!e.s2] };
    if (d > COOP.leash) { const dx = a.x - p.x, dy = a.y - p.y; if (Math.sign(inp.mx) === Math.sign(dx)) inp.mx = 0; if (Math.sign(inp.my) === Math.sign(dy)) inp.my = 0; }   // can't wander off screen
    out[G.gid] = netGuestCar(game, w, a, G.prof, safe && !a.duelLive ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp, dt);
  }
  return out;
}
// A FRIEND'S CAR: 9 on their keyboard gets their hero in or out of the car they have equipped in their own garage, anywhere a
// car can go (they have no parked car in your world). At the wheel: car speed, no fighting, eight headings, and a shield of its
// own that mends after a while (vehicles.js)
function netGuestCar(game, w, a, prof, inp, dt) {
  const G = prof && prof.garage, car = G && G.cur && G.owned && G.owned[G.cur] ? G.cur : null, S = vehShield(game, a);
  if (performance.now() - S.hitAt > VEH.shield.wait && S.hp < S.max) S.hp = Math.min(S.max, S.hp + S.max * VEH.shield.regen * dt / 1000);
  if (S.broken && S.hp >= S.max) S.broken = false;
  if (inp.veh) {
    if (a.driving) { a.driving = null; game.toast(`${a.label} parks and steps out`, a.marker); }
    else if (!car) game.toast(`${a.label} has no car yet`, '#ff9a8a');
    else if (!canDrive(w, a)) game.toast('No driving here', '#ff9a8a');
    else if (S.broken) game.toast(`${a.label}'s car is still being mended`, '#ff9a8a');
    else { a.driving = car; a.vLook = [G.paint && G.paint[car], G.tint && G.tint[car]]; a.vDir = 2; a.vStun = 0; a.vx = a.vy = 0; game.toast(`${a.label} drives off in a ${vehModel(car).name}`, a.marker); }
  }
  if (a.driving && !canDrive(w, a)) a.driving = null;
  if (!a.driving) return inp;
  if (Math.abs(inp.mx || 0) > 0.2 || Math.abs(inp.my || 0) > 0.2) a.vDir = vehDirOf(inp.mx || 0, inp.my || 0);
  return { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, dash: false, block: false };
}
// something for your friends (onMonsterKill, gainGold and collectDrops in world.js, the black hole boss in caves.js), kept until
// each confirms it: kills and kill gold go to everyone who is with you; loot (gid given) only to whoever picked it up
function netShare(game, k, v, gid) {
  const w = game.world; if (game.menu || !w) return;   // (only what is earned out in the world: not quest, login or menu rewards)
  // LIST2 item 20 (2026-11-28): a kill also says what it is worth to a level card (hw), and whether it was an Alpha (ak) or a
  // mimic (mi), read off the monster itself (NET_KILLM, set round onMonsterKill below); a guest on an older build ignores them
  if (k === 'kill' && NET_KILLM.m) { const m = NET_KILLM.m; v = Object.assign({}, v, { hw: typeof hsKillWorth === 'function' ? hsKillWorth(m) : undefined, ak: m.alphaKey ? 1 : undefined, mi: m.mimic ? 1 : undefined }); }
  for (const G of netGuestList(game)) {
    if (gid ? G.gid !== gid : !netGuestActor(w, G.gid)) continue;
    G.rwSeq++; G.rw.push({ n: G.rwSeq, k, v }); if (G.rw.length > 300) G.rw.shift();
  }
}
// drawn on the host's screen (main.js): each friend's panel (the first one as big as yours, the others as small bars) and their falls
function netHostHud(game, w, now) {
  const gs = netGuestList(game).map(G => ({ G, a: netGuestActor(w, G.gid) })).filter(x => x.a); if (!gs.length) return;
  const first = gs[0].a; drawHUD(first, 1, now, `${first.label} · ${className(first.cls)}`);
  netMiniBars(gs.slice(1).map(({ a }) => ({ a, name: a.label, col: a.marker })));
  gs.forEach(({ a }, i) => { if (a.dead || a.hp <= 0) text(`${a.label} is down · back in ${Math.max(0, Math.ceil((COOP.revive - (a.coopDown || 0)) / 1000))}s`, VW - 90, 76 + (gs.length - 1) * 16 + 12 + i * 10, '#ff9a8a', 7); });
}
// who an NPC is (sent every 2 s): their job, name and line, so a friend's game can talk to them and open the right shop
const netNpcInfo = a => ({ role: a.role, label: a.label, line: a.line, favour: a.favour, town: a.town, away: !!a.away, storyNpc: a.storyNpc, wanderer: a.wanderer ? JSON.parse(JSON.stringify(a.wanderer)) : undefined });
// a snapshot entry without what costs bytes and says nothing: false flags, empty fields, a monster's mana (a 40-monster fight
// was 15 KB a snapshot). Numbers the guest does sums with (z, scale, hp) always stay, even at 0 or 1.
function netSlim(e) {
  for (const k in e) if (e[k] === false || e[k] === null || e[k] === undefined || (k === 'pid' && !e[k]) || (k === 'who' && !e[k])) delete e[k];
  if (e.k === 'monster') { delete e.mp; delete e.mm; }
  return e;
}
function netSnapshot(game, w) {
  const p = w.player, gs = w.actors.filter(a => a.netGid && !a.remove), heroes = [p, ...gs].filter(Boolean), near = a => heroes.some(h => Math.abs(a.x - h.x) < NET.near.x && Math.abs(a.y - h.y) < NET.near.y);
  const N = game.net, sendHost = !(N.hostT > 0); if (sendHost) N.hostT = NET.hostEvery; else N.hostT -= NET.send;
  const rw = {}; for (const G of netGuestList(game)) rw[G.gid] = G.rw;
  const profs = sendHost ? Object.fromEntries(netGuestList(game).map(G => [G.gid, G.prof])) : undefined;   // (so each friend can draw the others)
  if (!netShareable(w)) return { at: performance.now(), clock: game.profile.clock, host: sendHost ? game.profile : undefined, gp: profs, away: true, acts: [], fl: [], rw, trades: Object.values(N.trades || {}) };   // (indoors: friends wait outside)
  const acts = w.actors.filter(a => !a.remove && (a.kind === 'player' || a.kind === 'monster' || a.kind === 'npc') && near(a)).map(a => ({
    i: netIdOf(a), k: a.kind, who: a === p ? 'h' : a.netGid || 0, sp: a.sp, tr: a.tier, npc: a.npc, pid: a.heroPartner ? (partnerOf(game.profile) || {}).id : a.netPartner || 0, ppt: a.heroPartner ? (partnerOf(game.profile) || {}).paint : a.netPartner ? a.netPaint : undefined, pet: !!a.pet && !a.heroPartner && !a.netPartner, nb: !!a.npcBody,
    x: Math.round(a.x), y: Math.round(a.y), z: Math.round(a.z || 0), d: a.dir, an: a.anim, t: Math.round(a.t || 0), am: a.animMul > 1 ? Math.round(a.animMul * 100) / 100 : undefined, lp: a.loop, hp: Math.round(a.hp), mh: a.maxHp, mp: Math.round(a.mp || 0), mm: a.maxMp,
    dd: !!a.dead, lv: a.kind === 'player' ? a.lv : undefined, lc: a.kind === 'player' ? a.layerChoice : undefined, gq: a.kind === 'player' && a.gstPct < 100 ? a.gstPct : undefined, ct: a.kind === 'player' && a.counterT > 0 ? Math.round(a.counterT) : undefined, cw: a.crushWind > 0 ? Math.round(a.crushWind) : undefined, fg: a.fgUp > 0 ? Math.round(a.fgSt) : undefined, wu: a.kind === 'monster' && a.windup ? [Math.round(a.windup.t), a.windup.small ? 1 : 0] : undefined, ss: a.kind === 'monster' && a.status ? Object.keys(a.status).filter(k => a.status[k]).map(k => { const v = a.status[k], t = typeof v === 'number' ? v : v && v.t; return t > 0 && t < 1e6 ? `${k}:${Math.round(t)}` : k; }).join(',') || undefined : undefined,   /* (with the ms left, so a friend sees the status timer lines: statustimer.js) */ ru: a.rushUntil > performance.now() ? Math.round(a.rushUntil - performance.now()) : undefined, rc: a.rushUntil > performance.now() ? a.rush || 0 : undefined, fr: a.foeRole || undefined, fa: a.arAim > 0 && a.arAt ? [Math.round(a.arAim), Math.round(a.arAt.x), Math.round(a.arAt.y)] : a.shCast > 0 ? [Math.round(a.shCast)] : undefined, fc: a.fcCharge ? [+a.fcCharge.dx.toFixed(3), +a.fcCharge.dy.toFixed(3), Math.round(a.fcCharge.len), a.fcCharge.wind ? Math.round(a.fcCharge.t) : -1] : undefined, lb: a.label || (a.heroPartner ? (partnerOf(game.profile) || {}).name : undefined), mk: a.netGid ? a.marker : undefined, b: !!a.boss, kt: a.kit || undefined, wk: a.wildKit || undefined, sc: a.scale, al: !!a.ally, tc: Math.round(a.transcend || 0), le: a.layerEl, dr: a.driving || null, vd: a.vDir, vl: a.driving ? (a.vLook || (a === p ? [garageOf(game.profile).paint[a.driving], garageOf(game.profile).tint[a.driving]] : undefined)) : undefined, rd: !!a.riding, st: a.state, rh: a.kind === 'player' && a.dead ? Math.round(a.reviveHold || 0) : undefined, nf: sendHost && (a.role || a.wanderer || a.storyNpc) ? netNpcInfo(a) : undefined })).map(netSlim);
  const fl = []; for (const f of w.floats || []) if (!f.netSent) { f.netSent = true; fl.push({ x: Math.round(f.x), y: Math.round(f.y), s: f.str, c: f.col, z: f.size }); }
  const vis = netVisPack(w, near);
  const me = {}; for (const a of gs) { const o = {}; for (const k of NET_ME) if (a[k] !== undefined) o[k] = a[k]; me[a.netGid] = JSON.parse(netPackJSON(o, w)); }
  let ob; if (!(N.obT > 0)) { N.obT = NET.obEvery; ob = netObjPack(w, heroes); } else N.obT -= NET.send;
  return { at: performance.now(), clock: game.profile.clock, host: sendHost ? game.profile : undefined, gp: profs, acts, fl, rw, vis, ob, me, chat: N.chat, pq: N.pq, trades: Object.values(N.trades || {}), duel: N.duel, duelAsk: N.duelAsk, duelNews: N.duelNews, wt: netWorldTag(game, w), rift: w.rift ? JSON.parse(netPackJSON(w.rift, w)) : null, shake: w.shake || 0, flash: w.flash || null, spell: w.spellName || null };
}
// WORLD OBJECTS near the heroes, every half second: the ones built with the world travel as just a key (type and place)
// plus '|o' when a chest stands open; what is missing from the list was broken, smashed or taken. Things that appeared
// since (random crates and chests, camps, landmarks) travel whole.
const netObjKey = o => `${o.bank},${Math.round(o.x)},${Math.round(o.bottom)}`;   // (no frame number: an opening chest animates)
function netObjPack(w, heroes) {
  const base = [], dyn = [];
  for (const o of w.objects) {
    if (o.decor || typeof o.draw === 'function' || o.breaking != null) continue;
    if (!heroes.some(h => Math.abs(o.x - h.x) < NET.near.x && Math.abs(o.bottom - h.y) < NET.near.y)) continue;
    if (o.netBase) base.push(netObjKey(o) + (o.opened ? '|o' : '')); else dyn.push(o);
  }
  return { at: heroes.map(h => [Math.round(h.x), Math.round(h.y)]), base, dyn: netPackJSON(dyn, w) };
}
// the guest's side: inside the same boxes, drop what the host no longer has, open what the host opened, swap in the new things
function netObjApply(game, w, ob) {
  const N = game.net, inBox = o => ob.at.some(([x, y]) => Math.abs(o.x - x) < NET.near.x && Math.abs(o.bottom - y) < NET.near.y);
  const keep = new Map(ob.base.map(s => s.split('|')));
  const dp = netDataPaths().byPath, dyn = JSON.parse(ob.dyn, (k, v) => !v || typeof v !== 'object' ? v : v.$a !== undefined ? (N.acts[v.$a] || null) : v.$d !== undefined ? (dp[v.$d] || null) : v);
  w.objects = w.objects.filter(o => {
    if (o.decor || typeof o.draw === 'function' || !inBox(o)) return true;
    if (!o.netBase) return false;   // (the host's new things from last time: replaced below)
    const k = netObjKey(o); if (!keep.has(k)) return false;
    if (keep.get(k) === 'o' && !o.opened) { o.opened = true; o.openT = 1e5; }
    return true;
  });
  for (const o of dyn) if (o) w.objects.push(o);
  w._grid = null;
}
// the effect lists as JSON: heroes and monsters inside them become {$a: id} (the guest swaps in its own copy), numbers lose
// their long tails, and anything the page can't send (functions, images, the world itself) is left out
function netVisPack(w, near) {
  const out = {};
  for (const k in NET_VIS) {
    let L = (w[k] || []).filter(o => o && (o.x == null || near(o)));
    const max = NET_VIS_MAX[k] || NET_VIS_MAX.other; if (L.length > max) L = L.slice(-max);
    if (L.length) out[k] = L;
  }
  return netPackJSON(out, w);
}
function netPackJSON(out, w) {
  const seen = new WeakSet(), data = netDataPaths().byObj;
  return JSON.stringify(out, function (key, v) {
    if (typeof v === 'number') return Math.round(v * 100) / 100;
    if (!v || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
    if (v === w || (typeof HTMLElement !== 'undefined' && v instanceof HTMLElement) || (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) || v instanceof CanvasRenderingContext2D) return undefined;
    if (key !== '' && v.kind && 'hp' in v && v.x != null) return { $a: netIdOf(v) };
    if (data.has(v)) return { $d: data.get(v) };
    if (seen.has(v)) return undefined; seen.add(v); return v;
  });
}

// ---- GUEST
function netJoin(game, m) {
  m.msg = 'Looking for the room…';
  netApi('info?room=' + m.code).then(info => { if (info.full) { m.msg = `Room ${m.code} is full (four players) · if you just left it, try again in a few seconds`; return; } location.href = zchHref(`index.html?join=${m.code}&seed=${info.seed}`); }).catch(() => { m.msg = `No room ${m.code} here`; });
}
// on the title screen, after a reload into the host's world (?join=CODE&seed=N): join and start
function netGuestBoot(game) {
  // (2026-12-01: joined, but the end of loading put the title back up: straight back into the host's world)
  if (game.net && game.net.role === 'guest' && game.net.wObj) { game.world = game.net.wObj; game.scene = 'world'; game.menu = null; return true; }
  if (game.netBoot) return false; const room = netParams().get('join'); if (!room) return false;
  // (2026-12-01: not until every script has run, so all the game's parts, the invasion's too, are there when the join comes back)
  // (and not until the start-up has built the title's town: main.js puts the title up when it is done, which would undo a join made sooner)
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.netBoot = true;
  const pr = game.saved || newProfile(0); game.profile = JSON.parse(JSON.stringify(pr));
  // an INVADER (invasion.js, ?inv=1): the join says so, and the host's game makes them one
  if (netParams().get('inv') === '1') {
    // (2026-12-08, the user: "when i go back into the game invasion is still active": the crossing's address stays in the tab, so a
    // reload, or a phone bringing the tab back, crossed into that world again. A crossing is used once: this tab remembers it)
    let used = null; try { used = sessionStorage.getItem('zch_inv_used'); } catch (e) {}
    if (used === room) { location.replace(zchHref('index.html')); return true; }
    try { sessionStorage.setItem('zch_inv_used', room); } catch (e) {}
    game.invGuest = true; game.profile.invasion = 1;
  }
  netDataPaths(); game.refreshPlayer = () => {};   // (a guest's hero on screen is the host's copy: nothing to rebuild here)
  game.save = () => { if (game.net) { saveGame(netMine(game)); game.net.profDirty = true; } };   // (only the guest's own profile, with their own clock; the host rebuilds Player 2 from it)
  { const cm = game.closeMenu.bind(game); game.closeMenu = () => { cm(); game.save(); }; }   // (gear or cards changed in a menu: saved and sent)
  for (const k of ['goTown', 'goHub', 'goAdventure', 'goTraining', 'goArena']) game[k] = () => game.toast('Only the host decides where you go · Esc leaves the room', '#ffb07a');   // (a guest stays in the host's world)
  game.backToTitle = () => { const N = game.net; if (N && !N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); };   // (the main menu from the pause screen: leave the room properly)
  netApi('join?room=' + room, { profile: game.profile }).then(r => {
    const gid = r.gid, IN = `in?room=${room}&gid=${gid}`;
    game.profile.coopLast = { room, at: Date.now() };   // (REJOIN in the menu; saved with the first save below)
    game.net = { role: 'guest', room, gid, IN, snap: null, acts: {}, held: {}, sendT: 0, pollT: 0, busy: false, seen: false, ack: 0, myClock: game.profile.clock, heard: performance.now() };
    game.closeMenu(); game.world = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 }); game.world.actors = []; game.scene = 'world'; game.net.wObj = game.world;   // (the one world a guest may be in: changed only by following the host)
    game.toast(`Joined room ${room}: waiting for the host…`, '#8fd8ff');
    addEventListener('pagehide', () => { if (!game.net.lost) navigator.sendBeacon(srvUrl(`net/leave?who=guest&gid=${gid}&room=${room}`)); });   // (closing the tab steps out of the room at once)
    setInterval(() => { const M = game.net; if (M && !M.lost && performance.now() - (M.sentAt || 0) > 900) { M.sentAt = performance.now(); netApi(IN, { mx: 0, my: 0, ack: M.ack }).catch(() => {}); } }, 1000);   // (a heartbeat while this tab is in the background and draws no frames, so the host doesn't think you left)
  }).catch(e => { game.invGuest = false; game.toast(e === 409 ? `Room ${room} is full (four players) · if you just left it, try again in a few seconds` : `Room ${room} is gone`, '#ff9a8a'); try { history.replaceState(null, '', zchHref('index.html')); } catch (er) {} });
  delete game.profile.invasion;
  return true;
}
// each guest frame (main.js, in place of the world's own update): send keys, fetch the newest snapshot, move toward it
function netGuestFrame(game, dt) {
  const N = game.net, w = game.world; if (!w) return;
  netRollKeys(game); netChatKeys(game); netEmoteKeys(game); netSpectateKeys(game, w);   // the quick-chat and emote wheels first (their Esc only closes them), and whom to watch while down (netparty.js, netquest.js)
  if (hit('Escape') || N.lost > 2500) { if (!N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); return; }   // (leaving frees the room for you to rejoin; the host keeps it)
  if (N.lost) { N.lost += dt; return; }
  if (N.wObj && (game.world !== N.wObj || game.scene !== 'world')) { game.world = N.wObj; game.scene = 'world'; game.outside = null; game.toast('Only the host decides where you go · Esc leaves the room', '#ffb07a'); return; }   // (a door, a raid or a ferry tried to take you somewhere on your own)
  if (netGuestTalk(game, w)) { N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); return; }   // (talking or shopping: your hero stands still meanwhile)
  if (hit('Tab', 'KeyI') || hit('KeyX')) { const inv = hit('Tab', 'KeyI'); N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(inv ? inventoryMenu(game) : logMenu()); return; }   // (your own inventory and log; Player 2 stands still meanwhile)
  if (hit('KeyU') && w.overworld && !w.interior && !w.cave && !w.rift) { N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(towerMenu()); return; }   // the Abyss Tower: your choice goes to the host as a request (netplay.js)
  if (hit('KeyT') && netTradeKey(game, w)) return;   // trade with the player beside you (nettrade.js)
  const pad = readPad(SOLO), H = N.held; for (const k of ['atk', 'dash', 'layer', 'fsel']) if (pad[k]) H[k] = true; if (hit(VEH.key)) H.veh = true; pad.spell.forEach((s, j) => { if (s) (H.spell = H.spell || [false, false, false])[j] = true; });
  N.sendT -= dt; N.pollT -= dt;
  if (N.sendT <= 0) { N.sendT = NET.inSend; N.sentAt = performance.now(); netApi(N.IN, { mx: pad.mx, my: pad.my, block: pad.block, lh: !!pad.layerHeld, atk: !!H.atk, dash: !!H.dash, layer: !!H.layer, fsel: !!H.fsel, veh: !!H.veh, rv: isDown('Enter'), spell: H.spell || [false, false, false], ack: N.ack, prof: N.profDirty ? netMine(game) : undefined }).catch(() => {}); N.held = {}; N.profDirty = false; }
  netGuestPoll(game, 0);
  if (N.snap) netApply(game, w, N.snap, dt);
  netGuestTitles(game, dt);   // titles, the party ones too, on your own save (netsocial.js)
  for (const a of w.actors) a.t = (a.t || 0) + dt;
  netAgeVis(w, dt);
  w.floats = (w.floats || []).filter(f => (f.t += dt) < 900); for (const f of w.floats) { f.y -= dt * 0.03; f.x += (f.vx || 0) * dt / 1000; }
}
// fetch the newest snapshot (each guest frame, and the trade window while it is open); the trades in it are kept at once
// (only answers that bring nothing new count as the host going quiet: a guest tab that sat in the background isn't the host's fault)
function netGuestPoll(game, dt) {
  const N = game.net; N.pollT -= dt; if (N.pollT > 0 || N.busy) return;
  N.pollT = NET.poll; N.busy = true;
  netApi('snap?room=' + N.room).then(s => { if (s && (!N.snap || s.at !== N.snap.at)) { N.snap = s; N.trades = s.trades || []; N.duel = s.duel || null; N.pqShown = s.pq || []; N.heard = performance.now(); N.slow = false; netTradeOffered(game); netDuelHeard(game, s); netChatFromSnap(game, s); } else if (!N.slow && performance.now() - N.heard > NET.stale) { N.slow = true; game.toast('The host is not responding…', '#ffb07a'); } }).catch(e => { if (e === 404 && !N.lost) { N.lost = 1; game.toast('The host closed the room · back to the title', '#ff9a8a'); } }).finally(() => { N.busy = false; });
}
// a guest hears the duel news, and a challenge addressed to them opens its Y / N box
function netDuelHeard(game, s) {
  const N = game.net, n = s.duelNews; if (N.duelNewsSeen === undefined) N.duelNewsSeen = n ? n.id : 0;   // (news from before you joined stays unsaid)
  else if (n && n.id !== N.duelNewsSeen) { N.duelNewsSeen = n.id; game.toast(n.str, '#ffd27a'); }
  const A = s.duelAsk; if (A && A.to === N.gid && A.id !== N.duelAskSeen && !game.menu) { N.duelAskSeen = A.id; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(netDuelAskMenu(A.from, A.id)); }
}
// a friend opened a trade with you: the window opens (unless you are busy in another menu; it waits for you to close it)
function netTradeOffered(game) {
  const T = ntMine(game); if (!T || game.menu || T.id === game.net.tradeClosed) return;
  const N = game.net; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {});   // (your hero stands still while you trade)
  game.openMenu(netTradeMenu(T.id));
}
// ENTER beside someone in the host's world: the same talk as playing alone (shops, quests, the notice boards, favours, wanderers'
// errands), all on the guest's own save. In town and indoors J, F and Space talk too, as they do alone.
function netGuestTalk(game, w) {
  const p = w.player, N = game.net; if (!p || p.dead || game.menu || (N.duel && (N.duel.a === N.gid || N.duel.b === N.gid)) || netNearDowned(game, w)) return false;   // (in a duel your keys fight; beside a fallen friend Enter revives)
  const safe = w.interior ? !w.dojoRoom : !w.cave && !w.rift && inTown(p.x);
  if (!(hit('Enter') || (safe && hit('KeyJ', 'KeyF', 'Space')))) return false;
  try {
    if (safe) return netFarmTalk(game, w) || netHomeInvite(game, w) || townInteract(game, w) || netFarmAnimal(game, w);   // (the host's farm and home: netfarm.js)
    return storyNpcInteract(game, w) || wandererInteract(game, w);
  } catch (e) { console.warn('co-op talk', e); return false; }
}
// drawn on the guest's screen (main.js): the host's health on the right, as local co-op shows Player 2, and your own countdown when you fall
function netGuestHud(game, w, now) {
  const h = w.actors.find(a => a.netWho === 'h'), me = w.player;
  if (h) drawHUD(h, 1, now, `Host · ${className(h.cls)}`);
  netMiniBars(w.actors.filter(a => a.kind === 'player' && a !== me && a.netWho && a.netWho !== 'h').map(a => ({ a, name: a.label || netName((game.net.peers || {})[a.netWho]), col: a.marker || '#8fd8ff' })));   // the other friends, small
  if (me && (me.dead || me.hp <= 0)) text(`You are down · back in ${Math.max(0, Math.ceil((COOP.revive - (me.coopDown || 0)) / 1000))}s`, VW / 2, 120, '#ff9a8a', 9);
}
// the host is now in another world: build the same ground here (no monsters or loot of its own: those arrive in the snapshots)
function netGuestWorld(game, T) {
  const N = game.net, old = game.world, R = T.r || { f: 'ow' }; let w;
  if (R.f === 'ow' && old && old.overworld) { N.wid = T.id; N.wObj = old; return old; }   // (already out of doors: nothing to build)
  if (old && old.overworld) N.ow = old;   // (kept for the way back out)
  try {
    if (R.f === 'map') w = mapWorld(R.k, R.b || undefined);
    else if (R.f === 'void') w = makeVoidWorld();
    else w = N.ow || makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
  } catch (e) { console.warn('co-op world', e); return null; }
  for (const col of T.tints || []) if (w.bg) w.bg = tintCanvas(w.bg, col);
  Object.assign(w, { name: T.name, cave: T.cave, zone: T.zone, interior: T.interior, peaceful: T.peaceful, home: T.home, hall: T.hall, portals: [], onKill: () => {}, onPlayerDown: () => {} }); if (T.zoom) w.zoom = T.zoom;
  if (R.f === 'map' && MAPS[R.k] && MAPS[R.k].entry) w.entry = { x: MAPS[R.k].entry[0], y: MAPS[R.k].entry[1] };   // (indoors: the Exit mark)
  w.netHomeOf = T.ho; if (T.home && R.f === 'map') { if (netHomeOwner(game, T.ho)) netHostHome(game, w, R.k, netHomeOwner(game, T.ho)); else w.netHomeKey = R.k; }   // (no host profile yet: furnished when it comes)
  w.actors = []; w.drops = []; w.player = old && old.player;   // (the old hero stands in until the snapshot brings yours)
  N.wid = T.id; N.acts = {}; N.seen = false; N.awayClear = false;
  game.world = w; N.wObj = w; game.toast(T.r && T.r.f !== 'ow' ? `Following the host into ${T.name}…` : 'Back outside with the host', '#8fd8ff');
  return w;
}
// the host's home (or Relic Hall, or one of its rooms): the furniture, pedestals and decor come from the HOST's save, so they are
// laid out, and drawn, with the host's profile in place of the guest's own for that moment
function netHostHome(game, w, key, owner) {
  const N = game.net, withHost = fn => { const mine = game.profile; game.profile = owner || N.host || mine; try { return fn(); } finally { game.profile = mine; } };
  try { withHost(() => { placeHomeFeatures(w, MAPS[key]); if (!w.hall) placeDecor(w); }); } catch (e) { console.warn('co-op home', e); }
  for (const o of w.objects) if (typeof o.draw === 'function' && !o.netHost) { const d = o.draw; o.draw = (...args) => withHost(() => d(...args)); o.netHost = true; }
}
// between snapshots the guest ages the effects itself, so they play smoothly and vanish on time
function netAgeVis(w, dt) {
  for (const k in NET_VIS) {
    const L = w[k], life = NET_VIS[k]; if (!L || !L.length || !life) continue;
    for (const o of L) { o.t = (o.t || 0) + dt; if (k === 'particles') { o.x += (o.vx || 0) * dt / 1000; o.y += (o.vy || 0) * dt / 1000; } }
    w[k] = L.filter(o => o.t < (life === 'dur' ? o.dur : life === 'life' ? o.life : life === 'impact' ? IMPACT_MS : life));
  }
  if (w.flash) { w.flash.t += dt; if (w.flash.t > w.flash.dur) w.flash = null; }
}
// bring the local world in line with a snapshot: make what's new, ease what moved, drop what's gone
function netApply(game, w, S, dt) {   // (w can change: the host went down a black hole or into a rift)
  const N = game.net; if (S.clock != null) game.profile.clock = S.clock; if (S.host) N.host = S.host; if (S.gp) N.peers = S.gp;
  if (S.host || S.gp) { const known = N.known = N.known || new Set(), add = [N.host, ...Object.entries(N.peers || {}).filter(([k]) => k !== N.gid).map(([, v]) => v)].filter(pr => pr && !known.has(netName(pr)));   // (PLAYED WITH: the host and each friend, the first time they are seen)
    if (add.length) { for (const pr of add) { known.add(netName(pr)); netRemember(game, pr); } if (game.profile.coopLast && N.host) { game.profile.coopLast.host = netName(N.host); game.profile.coopLast.at = Date.now(); } game.save(); } }
  if (w.netHomeKey && netHomeOwner(game, w.netHomeOf)) { netHostHome(game, w, w.netHomeKey, netHomeOwner(game, w.netHomeOf)); w.netHomeKey = null; }
  if (!!S.away !== !!N.away) { N.away = !!S.away; game.toast(N.away ? 'The host went somewhere you cannot follow: you will be back with them when they come out' : 'You are back with the host!', '#8fd8ff'); }
  const myRw = S.rw && S.rw[N.gid]; if (myRw && myRw.some(e => e.n > N.ack)) netRewards(game, w, myRw);
  if (S.wt && S.wt.id !== N.wid && !S.away) { w = netGuestWorld(game, S.wt) || w; N.applied = null; }
  if (S.away) { if (!N.awayClear) { N.awayClear = true; for (const k in NET_VIS) w[k] = []; } return; }
  N.awayClear = false;
  if (S !== N.applied) {
    N.applied = S; const keep = new Set();
    for (const s of S.acts) {
      keep.add(s.i); let a = N.acts[s.i];
      if (!a) a = N.acts[s.i] = netMake(game, s, S); if (!a) continue;
      a.tx = s.x; a.ty = s.y; if (s.lv != null) a.lv = s.lv; if (s.mk) a.marker = s.mk;   // (the level on each hero's panel)
      Object.assign(a, { z: s.z, dir: s.d, anim: s.an, t: s.t, animMul: s.am || 1, loop: s.lp, hp: s.hp, maxHp: s.mh, dead: s.dd, label: s.lb, layerChoice: s.lc || a.layerChoice, gstPct: s.gq, counterT: s.ct, crushWind: s.cw, fgUp: s.fg != null ? 1 : 0, fgSt: s.fg, windup: s.wu ? { t: s.wu[0], small: !!s.wu[1], net: true } : null, /* (a spell wind-up: the boss telegraph or the small ! chip, foewindup.js; drawn only, the host casts) */ status: s.ss ? Object.fromEntries(s.ss.split(',').map(e => { const [k, ms] = e.split(':'), t = ms ? +ms : 9e9; return [k, k === 'burn' || k === 'poison' ? { t, dps: 0 } : t]; })) : {}, /* (the host's statuses, for the chips by the bar: world.js; placeholders, the host runs them) */ rushUntil: s.ru ? performance.now() + s.ru : 0, rush: s.rc || 0, foeRole: s.fr || null, arAim: s.fr === 'archer' && s.fa ? s.fa[0] : 0, arAt: s.fr === 'archer' && s.fa ? { x: s.fa[1], y: s.fa[2] } : null, shCast: s.fr === 'shaman' && s.fa ? s.fa[0] : 0, fcLane: s.fc ? { dx: s.fc[0], dy: s.fc[1], len: s.fc[2], wind: s.fc[3] >= 0, t: s.fc[3] } : null, boss: s.b, scale: s.sc, transcend: s.tc, layerEl: s.le, driving: s.dr, vDir: s.vd, vLook: s.vl, riding: s.rd, state: s.st });
      if (s.mp != null) { a.mp = s.mp; a.maxMp = s.mm || a.maxMp; }
      if (s.nf) Object.assign(a, s.nf);
      a.reviveHold = s.rh || 0;   // (the ring over a fallen friend)
      if (s.kt) { a.kit = s.kt; a.wildKit = s.wk; }   // (a boss's fighting kit: the guest gets its health bar)   // (an NPC's job and lines: the guest can talk to them)
      if (!w.actors.includes(a)) w.actors.push(a);
      a.netWho = s.who; if (s.who === N.gid) { w.player = a; if (S.me && S.me[N.gid]) Object.assign(a, S.me[N.gid]); }
      if (!N.seen && s.who === N.gid) { N.seen = true; a.x = s.x; a.y = s.y; if (!N.greeted) { N.greeted = true; game.toast('You are in the host\'s world! Esc leaves', '#8fd8ff'); } }   // (the welcome once, not after every black hole)
    }
    w.actors = w.actors.filter(a => keep.has(a.netId)); for (const id in N.acts) if (!keep.has(+id)) delete N.acts[id];
    for (const f of S.fl || []) { floatText(w, f.x, f.y, f.s, f.c, f.z); if (typeof netFloatChime === 'function') netFloatChime(game, w, f); }   // (a friend's own Rally or Flawless chimes on their side: rally.js)
    const dp = netDataPaths().byPath, V = S.vis ? JSON.parse(S.vis, (k, v) => !v || typeof v !== 'object' ? v : v.$a !== undefined ? (N.acts[v.$a] || null) : v.$d !== undefined ? (dp[v.$d] || null) : v) : {};
    for (const k in NET_VIS) w[k] = (V[k] || []).filter(o => o);
    w.shake = S.shake || 0; w.flash = S.flash; w.spellName = S.spell; w.rift = S.rift || null;
    if (S.ob) netObjApply(game, w, S.ob);
  }
  for (const a of w.actors) if (a.tx != null) { a.x += (a.tx - a.x) * NET.lerp; a.y += (a.ty - a.y) * NET.lerp; }
  if (!w.player) w.player = w.actors[0] || w.player;
}
// the guest's share of the fight, into their own save (with their own clock, not the host's)
const netMine = game => { const c = JSON.parse(JSON.stringify(game.profile)); c.clock = game.net.myClock; return c; };   // (the guest's own profile, with their own clock)
function netRewards(game, w, list) {
  const N = game.net, pr = game.profile, rp = game.refreshPlayer; game.refreshPlayer = () => {};   // (their hero on screen is the host's copy: nothing to rebuild here)
  try {
    for (const e of list) {
      if (e.n <= N.ack) continue; N.ack = e.n;
      if (e.k === 'gold') pr.gold = (pr.gold || 0) + e.v;
      else if (e.k === 'exp') netGainExp(game, e.v);
      else if (e.k === 'kill') netKill(game, w, e.v);
      else if (e.k === 'trade') netApplyTrade(game, e.v);
      else if (e.k === 'partyChest') netPartyChest(game, e.v);
      else if (e.k === 'partyQuest') netPqPaid(game, e.v);
      else if (e.k === 'dungeon') netDungeonPaid(game, e.v);
      else if (e.k === 'feast') netFeastGot(game, e.v);
      else if (e.k === 'stat') bumpStat(e.v);
      else if (e.k === 'statMax' && e.v && e.v.k) { const st = game.profile.stats = game.profile.stats || {}; st[e.v.k] = Math.max(st[e.v.k] || 0, e.v.n || 0); }   // (a record that keeps the highest, like the best combo: combopay.js)   // (a party stat: netsocial.js)
      else if (e.k === 'caveBoss') { netGainExp(game, killExp(e.v.rank) * (10 + e.v.rank)); bumpStat('holeBosses'); questEvent(game, 'cave'); }
      else if (e.k === 'drop') {
        if (e.v.kind === 'coin') { pr.coins = (pr.coins || 0) + 1; game.toast('A Summon Coin! (+1)', '#ffd23f'); }
        else { const d = JSON.parse(JSON.stringify(e.v)); if (d.item && d.item.uid) d.item.uid = uid(); game.pickup(d); N.profDirty = true; }   // (a fresh id from the guest's own counter: the host's could match a card they already have)
      }
    }
  } catch (err) { console.warn('co-op reward', err); }
  game.refreshPlayer = rp;
  saveGame(netMine(game));   // (game.save is off for a guest; this writes only their own profile)
}
// EXP on the guest's own profile (their hero on screen is the host's copy: the new level reaches it through netGuestProfile)
function netGainExp(game, n) {
  const N = game.net, pr = game.profile; if (pr.lv >= MAX_LV) return;
  // LIST2 item 20: the guest's own Heart Wisdom, as game.gainExp gives it alone (heart.js)
  if (n > 0 && typeof heartBonus === 'function' && typeof heartRoll === 'function') { const b = heartBonus(pr, 'wisdom'); if (b) n = heartRoll(n * (1 + b)); }
  pr.exp = (pr.exp || 0) + n; let ups = 0;
  while (pr.lv < MAX_LV && pr.exp >= expNeed(pr.lv)) { pr.exp -= expNeed(pr.lv); pr.lv++; ups++; }
  if (ups) { N.profDirty = true; logAdd(game, `LEVEL UP! You reached Lv ${pr.lv}`, '#ffd23f'); game.levelFx = { t: 0, lv: pr.lv, ups, gains: { hp: LV_GROWTH.hp * ups, mp: LV_GROWTH.mp * ups, atk: Math.round(LV_GROWTH.atk * ups), pts: POINTS_PER_LV * ups } }; }
}
// a kill in the host's world, counted on the guest's side as if they had played it alone: the EXP (a mini boss's bonus too), the
// kill count, and their own quests, daily contracts, season, side quests, story chapter and the zone guardians of their journey
function netKill(game, w, K) {
  const pr = game.profile, m = { sp: K.sp, tier: K.tier, x: K.x, y: K.y, miniBoss: K.mini, guardian: K.guardian, ally: false };
  netGainExp(game, killExp(K.tier) * (K.mini ? 5 : 1));
  pr.stats = pr.stats || {}; pr.stats.kills = (pr.stats.kills || 0) + 1; bumpStat('coopKills'); if (K.mini) bumpStat('miniBosses');
  questEvent(game, 'kill', { sp: K.sp, tier: K.tier, zone: K.zone, mini: !!K.mini });
  if (K.elite) { if (typeof dailyEvent === 'function') dailyEvent(game, 'bounty'); bumpStat('eliteKills'); }   // (an elite down: the daily bounty, foeelite.js)
  storyKill(game, w, m);
  if (K.guardian != null) journeyKill(game, w, m);
  try { netKillHooks(game, w, K); } catch (err) { console.warn('co-op kill hooks', err); }
}
// LIST2 item 20 (2026-11-28): THE HERO-SIDE KILL REWARDS FOR A GUEST. A solo kill runs onMonsterKill's wrapper chain; a guest's
// share of a kill in the host's world comes here instead, so the rewards that belong to the hero (their own save, nothing in the
// host's world) are run for the guest the same way:
//   hollowsoul.js  the level cards in the guest's deck and spell slots gain the kill's worth (hw from the host, else worked out
//                  here), with the guest's own Heart Kinship (heart.js wraps hsoulGain)
//   heart.js       Fortune: the guest's own second chance at the monster's card (a card straight into their collection, since a
//                  drop here would land in a copy of the host's world); Wisdom: in netGainExp above
//   foeelite.js    an elite's bonus EXP (its gold already comes as the host's kill gold; daily bounty and stat are in netKill)
//   morecards.js   the Monster Book's Elite and Giant pages (book.js already wraps netKill for the plain page)
// Not run for a guest, on purpose: everything that drops on the ground (the first card, the featured page's and the wish's second
// chance, a boss's Arcana, the elite's card: those land in the host's world, and whoever is nearest picks them up, as now), the
// host's gold (Golden Touch, Heart Bounty: the guest's gold is the host's figure, sent with it), Flawless (the host tracks each
// friend and sends their EXP), Soul Burst (its timer lives on the machine running the fight), and the host's own world (pets,
// zone events, Layer Mastery, the weekly lord, side-quest bosses). Each runs once, on the guest's machine, on the guest's profile.
function netKillHooks(game, w, K) {
  const N = game.net, pr = game.profile; if (!pr || !K) return;
  const m = { sp: K.sp, tier: K.tier || 0, x: K.x, y: K.y, miniBoss: K.mini, guardian: K.guardian, elite: K.elite, alphaKey: K.ak, mimic: K.mi, ally: false };
  if (typeof hsoulGain === 'function') {
    const lv = () => (pr.cards || []).reduce((t, c) => t + (c && c.hl ? c.hl.lv || 1 : 0), 0), l0 = lv();
    hsoulGain(game, w, K.hw > 0 ? K.hw : typeof hsKillWorth === 'function' ? hsKillWorth(m) : 1);
    if (lv() !== l0) N.profDirty = true;   // (a level card rose: the host's copy of this hero gets its new spell power)
  }
  if (!m.mimic && typeof heartBonus === 'function' && SPECIES[m.sp]) {
    const f = heartBonus(pr, 'fortune');
    if (f && Math.random() < CARD_DROP(m.tier) * f) { game.pickup({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier)) }); N.profDirty = true; }
  }
  if (m.elite && typeof FELITE !== 'undefined') netGainExp(game, killExp(m.tier) * FELITE.exp);
  if (typeof mbookKill === 'function' && typeof mbookPlace === 'function') {
    if (m.elite && SPECIES['el_' + m.sp]) mbookKill(game, 'el_' + m.sp, mbookPlace(w, m.x));
    if (m.alphaKey && SPECIES['gi_' + m.sp]) mbookKill(game, 'gi_' + m.sp, mbookPlace(w, m.x));
  }
}
// (the monster of the kill being counted, for netShare above; kept as a stack so a kill inside a kill can't mix them up)
const NET_KILLM = { m: null };
{ const ok = onMonsterKill; onMonsterKill = (game, w, m, ...a) => { const was = NET_KILLM.m; NET_KILLM.m = m || null; try { return ok(game, w, m, ...a); } finally { NET_KILLM.m = was; } }; }
function netMake(game, s, S) {
  let a = null;
  try {
    if (s.k === 'player') { const N = game.net, pr = s.who === N.gid ? game.profile : s.who === 'h' ? N.host : (N.peers || {})[s.who]; if (!pr) return null; a = makePlayerActor(pr, 0, s.x, s.y); }   // (the host's and the other friends' heroes wait for their profiles, sent every 2 s)
    else if (s.k === 'npc') { if (!D.npcs[s.npc]) return null; a = baseActor('npc', 2, s.x, s.y); a.npc = s.npc; }
    else if (s.pet) { if (!D.npcs['100']) return null; a = baseActor('monster', 0, s.x, s.y); Object.assign(a, { sp: s.sp, pet: { lv: 1 }, petKind: 'pet', tier: s.tr || 0, h: D.npcs['100'].h || 19, scale: s.sc || 1.15, pal: 0, plist: [], passives: {}, ally: true }); }   // (a hound, wolf or drake: an NPC sprite, as pet.js builds it)
    else if (s.pid) { a = baseActor('monster', 0, s.x, s.y); Object.assign(a, { bank: partnerBank(s.pid, s.ppt), heroPartner: true, ally: true, h: 26, label: 'Partner' }); }
    else { if (!SPECIES[s.sp] || (!D.monsters[s.sp] && !s.pet && !s.nb)) return null; a = makeMonster(s.sp, s.tr || 0, s.x, s.y); if (s.pet) a.pet = { lv: 1 }; if (s.nb) a.npcBody = true; a.ally = s.al; }
  } catch (e) { return null; }
  a.netId = s.i; a.x = s.x; a.y = s.y; return a;
}

;
// ==== js/nettrade.js ====
'use strict';
// TRADING in online co-op (net.js): T beside another player in the room opens a trade window on both games. Each side picks
// cards, gear (not what they are wearing, nor what their Hero Partner holds) and gold to give, sees the other's offer live, and
// presses R when happy. Any change to either offer clears both READY marks; when both are ready the swap happens.
// The HOST's game keeps every trade (N.trades) and decides it: a guest's moves ride in their key messages (tm), the state goes
// out in every snapshot, and each guest's half of a finished swap is a numbered reward (rw: 'trade'), resent until confirmed,
// that their own game applies to their own save. Each item gets a fresh id in its new owner's save.
const NTRADE = { reach: 60, goldStep: 100, goldBig: 1000, rows: 9 };
const ntMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
const ntName = (game, pid) => {
  const N = game.net; if (pid === ntMe(game)) return 'You';
  if (N.role === 'host') return netName((N.guests[pid] || {}).prof);
  return netName(pid === 'h' ? N.host : (N.peers || {})[pid]);
};
const ntList = game => game.net ? (game.net.role === 'host' ? Object.values(game.net.trades || {}) : game.net.trades || []) : [];
const ntFind = (game, id) => ntList(game).find(T => T.id === id);
const ntMine = game => ntList(game).find(T => T.a === ntMe(game) || T.b === ntMe(game));
const ntEmpty = () => ({ cards: [], gear: [], gold: 0 });
// what may go on the table: cards, and gear that is neither worn nor held by the Hero Partner
const ntCards = pr => pr.cards || [];
const ntGear = pr => (pr.gear || []).filter(g => !GEAR_SLOTS.some(s => pr.eq && pr.eq[s] === g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid)));

// T in the world (main.js for the host, net.js for a guest): trade with the nearest other player in reach
function netTradeKey(game, w) {
  const N = game.net, p = w.player; if (!N || !p || ntMine(game)) return false;
  let best = null, bd = NTRADE.reach;
  for (const a of w.actors) {
    if (a === p || a.kind !== 'player' || a.dead) continue;
    const pid = N.role === 'host' ? a.netGid : a.netWho; if (!pid || pid === ntMe(game)) continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; best = pid; }
  }
  if (!best) { game.toast('Stand next to a friend and press T to trade or duel', '#c9c1a8'); return true; }
  game.openMenu(netAskMenu(best)); return true;   // (trade or duel: netduel.js)
}
// a move in a trade: the host decides it at once; a guest's goes out with its next key message
function netTradeSend(game, m) {
  const N = game.net; if (N.role === 'host') netTradeMsg(game, 'h', m); else netApi(N.IN, { tm: [m] }).catch(() => {});   // (sent at once: the trade window has no key messages of its own)
}
// the host's side of every trade
function netTradeMsg(game, from, m) {
  const N = game.net; N.trades = N.trades || {}; const busy = pid => Object.values(N.trades).some(T => T.a === pid || T.b === pid);
  if (m.t === 'open') {
    if (busy(from) || busy(m.to)) return;
    const id = N.tradeSeq = (N.tradeSeq || 0) + 1;
    N.trades[id] = { id, a: from, b: m.to, offer: { [from]: ntEmpty(), [m.to]: ntEmpty() }, ready: {} };
    if (from === 'h' || m.to === 'h') game.openMenu(netTradeMenu(id));
    return;
  }
  const T = N.trades[m.id]; if (!T || (T.a !== from && T.b !== from)) return;
  if (m.t === 'cancel') { delete N.trades[m.id]; if ((T.a === 'h' || T.b === 'h') && game.menu && game.menu.type === 'ntrade') game.closeMenu(); game.toast('Trade called off', '#c9c1a8'); return; }
  if (m.t === 'offer') { T.offer[from] = { cards: (m.offer.cards || []).slice(0, 40), gear: (m.offer.gear || []).slice(0, 40), gold: Math.max(0, Math.floor(m.offer.gold || 0)) }; T.ready = {}; return; }
  if (m.t === 'ready') {
    T.ready[from] = !!m.v; if (!(T.ready[T.a] && T.ready[T.b])) return;
    delete N.trades[T.id];   // done: each side gives its own offer and gets the other's
    for (const [pid, other] of [[T.a, T.b], [T.b, T.a]]) {
      const give = T.offer[pid], get = T.offer[other], half = { give: { cards: give.cards.map(c => c.uid), gear: give.gear.map(g => g.uid), gold: give.gold }, get, with: other === 'h' ? netName(game.profile) : netName((N.guests[other] || {}).prof) };   // (the partner's own name, as each side sees it)
      if (pid === 'h') { netApplyTrade(game, half); if (game.menu && game.menu.type === 'ntrade') game.closeMenu(); }
      else { const G = N.guests[pid]; if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'trade', v: half }); } }
    }
  }
}
// one side of a finished swap, on that player's own save: their offer goes, the other's arrives (with fresh ids)
function netApplyTrade(game, half) {
  const pr = game.profile, give = half.give, get = half.get;
  const goneC = new Set(give.cards), goneG = new Set(give.gear);
  pr.cards = (pr.cards || []).filter(c => !goneC.has(c.uid)); pr.deck = (pr.deck || []).filter(u => !goneC.has(u)); pr.spells = (pr.spells || []).map(u => goneC.has(u) ? null : u);
  pr.gear = (pr.gear || []).filter(g => !goneG.has(g.uid)); for (const s of GEAR_SLOTS) if (pr.eq && goneG.has(pr.eq[s])) pr.eq[s] = null;
  pr.gold = Math.max(0, (pr.gold || 0) - (give.gold || 0)) + (get.gold || 0);
  for (const c of get.cards || []) { const k = JSON.parse(JSON.stringify(c)); k.uid = uid(); (pr.storage = pr.storage || { cards: [], gear: [] }); if (pr.cards.length >= 120) pr.storage.cards.push(k); else pr.cards.push(k); }
  for (const g of get.gear || []) { const k = JSON.parse(JSON.stringify(g)); k.uid = uid(); if (pr.gear.length >= 80) (pr.storage = pr.storage || { cards: [], gear: [] }).gear.push(k); else pr.gear.push(k); }
  const n = (get.cards || []).length + (get.gear || []).length;
  const got = [n ? `${n} item${n === 1 ? '' : 's'}` : '', get.gold ? `${get.gold} G` : ''].filter(Boolean).join(' and ') || 'nothing';
  game.toast(`Trade done with ${half.with}: ${got} received`, '#8fffd0');
  logAdd(game, `Traded with ${half.with}`, '#8fffd0');
  game.save(); if (game.refreshPlayer) game.refreshPlayer();
}

// ---- the trade window (menu type 'ntrade', registered in main.js)
function netTradeMenu(id) { return { type: 'ntrade', id, tab: 0, cur: 0, scroll: 0, pick: { cards: new Set(), gear: new Set() }, gold: 0 }; }
function ntOfferOf(game, m) { const pr = game.profile; return { cards: ntCards(pr).filter(c => m.pick.cards.has(c.uid)), gear: ntGear(pr).filter(g => m.pick.gear.has(g.uid)), gold: m.gold }; }
function updateNetTrade(game, m, dt) {
  if (game.net && game.net.role === 'guest') netGuestPoll(game, dt);   // (a guest's window keeps the trade live)
  const T = ntFind(game, m.id); if (!T) { game.closeMenu(); return; }   // (called off or finished)
  const me = ntMe(game), pr = game.profile, list = m.tab === 0 ? ntCards(pr) : m.tab === 1 ? ntGear(pr) : [];
  if (hit('Escape')) { netTradeSend(game, { t: 'cancel', id: m.id }); game.net.tradeClosed = m.id; game.closeMenu(); return; }   // (tradeClosed: not reopened before the host hears)
  if (hit('ArrowLeft', 'KeyA')) { m.tab = (m.tab + 2) % 3; m.cur = 0; m.scroll = 0; }
  if (hit('ArrowRight', 'KeyD')) { m.tab = (m.tab + 1) % 3; m.cur = 0; m.scroll = 0; }
  let changed = false;
  if (m.tab < 2) {
    if (hit('ArrowUp', 'KeyW')) m.cur = Math.max(0, m.cur - 1);
    if (hit('ArrowDown', 'KeyS')) m.cur = Math.min(Math.max(0, list.length - 1), m.cur + 1);
    m.scroll = Math.min(Math.max(m.scroll, m.cur - NTRADE.rows + 1), m.cur);
    if (hit('Enter', 'Space') && list[m.cur]) { const S = m.tab === 0 ? m.pick.cards : m.pick.gear, u = list[m.cur].uid; if (S.has(u)) S.delete(u); else S.add(u); changed = true; }
  } else {
    const before = m.gold;
    if (hit('ArrowUp', 'KeyW')) m.gold += NTRADE.goldStep; if (hit('ArrowDown', 'KeyS')) m.gold -= NTRADE.goldStep;
    if (hit('PageUp', 'KeyE')) m.gold += NTRADE.goldBig; if (hit('PageDown', 'KeyQ')) m.gold -= NTRADE.goldBig;
    m.gold = Math.max(0, Math.min(pr.gold || 0, m.gold)); changed = m.gold !== before;
  }
  if (changed) netTradeSend(game, { t: 'offer', id: m.id, offer: ntOfferOf(game, m) });
  if (hit('KeyR')) netTradeSend(game, { t: 'ready', id: m.id, v: !(T.ready && T.ready[me]) });
}
function drawNetTrade(game, m, now) {
  const T = ntFind(game, m.id); if (!T) return;
  const me = ntMe(game), other = T.a === me ? T.b : T.a, pr = game.profile, mine = T.offer[me] || ntEmpty(), theirs = T.offer[other] || ntEmpty();
  ctx.fillStyle = 'rgba(6,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`TRADE WITH ${ntName(game, other).toUpperCase()}`, VW / 2, 34, 14, now);
  const panel = (x, w, title, col) => { ctx.fillStyle = 'rgba(40,26,17,0.92)'; rrect(ctx, x, 52, w, 250, 6); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, 52.5, w - 1, 249, 6); ctx.stroke(); text(title, x + w / 2, 64, col, 9); };
  // left: what you give (pick from your own bag)
  panel(16, 300, 'YOU GIVE', '#ffd27a');
  ['CARDS', 'GEAR', 'GOLD'].forEach((t, i) => { const x = 36 + i * 92, on = m.tab === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.9)' : 'rgba(60,40,25,0.8)'; rrect(ctx, x, 74, 84, 14, 4); ctx.fill(); text(t, x + 42, 81, on ? '#ffe9a8' : '#a8a0b8', 7); });
  if (m.tab < 2) {
    const list = m.tab === 0 ? ntCards(pr) : ntGear(pr), S = m.tab === 0 ? m.pick.cards : m.pick.gear;
    if (!list.length) text(m.tab === 0 ? 'No cards to give' : 'No spare gear (worn gear stays on you)', 166, 150, '#8a8298', 7);
    list.slice(m.scroll, m.scroll + NTRADE.rows).forEach((it, i) => {
      const y = 96 + i * 20, on = m.scroll + i === m.cur, picked = S.has(it.uid);
      if (on) { ctx.fillStyle = 'rgba(255,233,168,0.12)'; rrect(ctx, 24, y - 2, 284, 18, 3); ctx.fill(); }
      text(picked ? '☑' : '☐', 34, y + 7, picked ? '#8fffd0' : '#8a8298', 9);
      text(m.tab === 0 ? cardName(it) : it.name, 48, y + 7, rankColor(it.tier), 7.5, 'left'); text(`[${RANKS[it.tier]}]`, 300, y + 7, rankColor(it.tier), 7, 'right');
    });
  } else {
    text(`${m.gold} G`, 166, 150, '#ffd23f', 16); text(`You have ${pr.gold || 0} G`, 166, 172, '#a8a0b8', 7);
    text('↑↓ ±100 · Q / E ±1000', 166, 188, '#9aa4b8', 7);
  }
  // right: what they give (their offer, live)
  panel(324, 300, `${ntName(game, other).toUpperCase()} GIVES`, '#8fd8ff');
  const rows = [...theirs.cards.map(c => [cardName(c), c.tier]), ...theirs.gear.map(g => [g.name, g.tier])];
  if (!rows.length && !theirs.gold) text('Nothing yet', 474, 150, '#8a8298', 7);
  rows.slice(0, 10).forEach(([name, tier], i) => { text(name, 340, 84 + i * 18, rankColor(tier), 7.5, 'left'); text(`[${RANKS[tier]}]`, 608, 84 + i * 18, rankColor(tier), 7, 'right'); });
  if (rows.length > 10) text(`…and ${rows.length - 10} more`, 340, 84 + 10 * 18, '#a8a0b8', 7, 'left');
  if (theirs.gold) text(`+ ${theirs.gold} G`, 474, 280, '#ffd23f', 10);
  // ready marks and keys
  const rd = pid => T.ready && T.ready[pid];
  text(rd(me) ? '✔ YOU ARE READY' : 'You: not ready', 166, 314, rd(me) ? '#8fffd0' : '#c9b89a', 8);
  text(rd(other) ? `✔ ${ntName(game, other).toUpperCase()} IS READY` : `${ntName(game, other)}: not ready`, 474, 314, rd(other) ? '#8fffd0' : '#c9b89a', 8);
  text(`You give ${mine.cards.length + mine.gear.length} item(s)${mine.gold ? ` + ${mine.gold} G` : ''} · ←→ cards / gear / gold · ↑↓ choose · Enter pick · R ready · Esc call off`, VW / 2, VH - 14, '#9a917c', 7);
}

;
// ==== js/netduel.js ====
'use strict';
// FRIENDLY DUELS in online co-op (net.js): T beside another player opens a small choice, TRADE or DUEL. A duel challenge pops up on
// the other player's screen (Y accept, N decline). Accepted, a glowing ring appears where you stand (anywhere, even in town),
// both heroes are healed, and after a 3-2-1 the two of you can hurt each other, and only each other. Nobody dies: the first to
// drop to 1 HP loses (as in the Dojo), and stepping out of the ring or leaving the room forfeits. Everyone sees the ring and
// hears who won; both are healed again at the end. The HOST's game runs every duel (N.duel); guests send their moves (dm) in
// their key messages and see the duel in the snapshot.
const NDUEL = { ring: 96, out: 22, count: 3000, ask: 15000, show: 3500 };
const ndMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
const ndName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : netName(pid === 'h' ? N.host : (N.peers || {})[pid]); };
const ndActor = (game, w, pid) => pid === 'h' ? w.player : netGuestActor(w, pid);

// the little choice after T (menu type 'ntask'): trade or duel with the player beside you
function netAskMenu(to) { return { type: 'ntask', to, cur: 0 }; }
function updateNetAsk(game, m) {
  if (hit('Escape')) { game.closeMenu(); return; }
  if (hit('ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD')) m.cur = 1 - m.cur;
  let go = hit('Enter', 'Space', 'KeyJ') ? m.cur : -1;
  if (clicked(VW / 2 - 90, 150, 180, 24)) go = 0; if (clicked(VW / 2 - 90, 180, 180, 24)) go = 1;
  if (go < 0) return;
  game.closeMenu();
  if (go === 0) netTradeSend(game, { t: 'open', to: m.to });
  else { netDuelSend(game, { t: 'duel', to: m.to }); game.toast(`Duel challenge sent to ${ndName(game, m.to)}`, '#ffd27a'); }
}
function drawNetAsk(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(ndName(game, m.to).toUpperCase(), VW / 2, 126, 12, now);
  ['TRADE', 'DUEL'].forEach((t, i) => { const y = 150 + i * 30, on = m.cur === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.92)' : 'rgba(40,26,17,0.9)'; rrect(ctx, VW / 2 - 90, y, 180, 24, 5); ctx.fill(); text(t, VW / 2, y + 12, on ? '#ffe9a8' : '#d8d0c0', 10); });
  text('↑↓ choose · Enter · Esc: back', VW / 2, 228, '#9a917c', 7);
}
// a challenge for you (menu type 'nduelask'): Y accept, N decline
function netDuelAskMenu(from, id) { return { type: 'nduelask', from, id, t: 0 }; }
function updateNetDuelAsk(game, m, dt) {
  m.t += dt; if (m.t > NDUEL.ask) { game.closeMenu(); return; }
  if (hit('KeyY', 'Enter')) { netDuelSend(game, { t: 'yes', id: m.id }); game.closeMenu(); }
  else if (hit('KeyN', 'Escape')) { netDuelSend(game, { t: 'no', id: m.id }); game.closeMenu(); }
}
function drawNetDuelAsk(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(40,12,16,0.94)'; rrect(ctx, VW / 2 - 150, 130, 300, 70, 8); ctx.fill(); ctx.strokeStyle = '#ff9a6a'; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 149.5, 130.5, 299, 69, 8); ctx.stroke();
  text(`${ndName(game, m.from)} challenges you to a duel!`, VW / 2, 150, '#ffe9a8', 10);
  text(`Y: accept · N: decline   (${Math.ceil((NDUEL.ask - m.t) / 1000)}s)`, VW / 2, 178, '#ffb07a', 8);
}
// a move in a duel: the host decides it at once; a guest's goes straight out
function netDuelSend(game, m) { const N = game.net; if (N.role === 'host') netDuelMsg(game, 'h', m); else netApi(N.IN, { dm: [m] }).catch(() => {}); }
// the host's side: challenges, answers, the start
function netDuelMsg(game, from, m) {
  const N = game.net, w = game.world; if (!w) return;
  if (m.t === 'duel') {
    if (N.duel || (N.duelAsk && performance.now() - N.duelAsk.at < NDUEL.ask) || from === m.to) return;
    N.duelAsk = { id: (N.duelSeq = (N.duelSeq || 0) + 1), from, to: m.to, at: performance.now() };
    if (m.to === 'h') game.openMenu(netDuelAskMenu(from, N.duelAsk.id));
    return;
  }
  const A = N.duelAsk; if (!A || A.id !== m.id || from !== A.to) return; N.duelAsk = null;
  if (m.t === 'no') { netDuelNews(game, `${ndName(game, A.to)} turned down the duel`); return; }
  const a = ndActor(game, w, A.from), b = ndActor(game, w, A.to);
  if (!a || !b || a.dead || b.dead || Math.hypot(a.x - b.x, a.y - b.y) > NDUEL.ring * 2) { netDuelNews(game, 'The duel is off: you need to be together'); return; }
  const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  N.duel = { id: A.id, a: A.from, b: A.to, cx, cy, r: NDUEL.ring, phase: 'count', t: NDUEL.count };
  for (const x of [a, b]) Object.assign(x, { hp: x.maxHp, mp: x.maxMp, duelId: A.id, duelLive: false, driving: null, transcend: 0 });
  netDuelNews(game, `DUEL: ${ndName(game, A.from)} vs ${ndName(game, A.to)}!`);
}
// news for everyone in the room (host toast now; guests through the snapshot)
function netDuelNews(game, str) { const N = game.net; N.duelNews = { id: (N.duelNewsId = (N.duelNewsId || 0) + 1), str }; game.toast(str, '#ffd27a'); }
// each host frame (net.js netHostTick): the countdown, the ring, a forfeit, the end
function netDuelTick(game, w, dt) {
  const N = game.net, D = N.duel; if (!D) { if (N.duelAsk && performance.now() - N.duelAsk.at > NDUEL.ask) N.duelAsk = null; return; }
  const a = ndActor(game, w, D.a), b = ndActor(game, w, D.b);
  if (!a || !b) { netDuelEnd(game, w, a ? D.a : D.b, 'the other left'); return; }
  if (D.phase === 'count') { D.t -= dt; if (D.t <= 0) { D.phase = 'fight'; a.duelLive = b.duelLive = true; } return; }
  for (const [x, pid, other] of [[a, D.a, D.b], [b, D.b, D.a]]) if (Math.hypot(x.x - D.cx, x.y - D.cy) > D.r + NDUEL.out) { netDuelEnd(game, w, other, `${ndName(game, pid)} stepped out of the ring`); return; }
}
// a duelist dropped to 1 HP (combat.js holds them there): the other one wins
function netDuelDown(def) {
  const game = window.GAME, N = game && game.net, D = N && N.duel; if (!D || D.phase !== 'fight' || N.role !== 'host') return;
  const w = game.world, loser = ndActor(game, w, D.a) === def ? D.a : D.b;
  netDuelEnd(game, w, loser === D.a ? D.b : D.a, `${ndName(game, loser)} is down`);
}
function netDuelEnd(game, w, winner, why) {
  const N = game.net, D = N.duel; N.duel = null;
  for (const pid of [D.a, D.b]) { const x = ndActor(game, w, pid); if (x) Object.assign(x, { duelId: null, duelLive: false, hp: x.maxHp, mp: x.maxMp, dead: false, state: 'free' }); }
  netDuelNews(game, `${ndName(game, winner)} WINS THE DUEL! (${why})`);
}
// the ring on the ground (main.js, in world space) and the countdown (screen space), on every screen in the room
function netDuelState(game) { const N = game.net; return N && N.duel; }
function drawNetDuelRing(game, now) {
  const D = netDuelState(game); if (!D) return;
  const pulse = 0.55 + 0.3 * Math.sin(now / 160);
  ctx.save(); ctx.globalAlpha = pulse; ctx.strokeStyle = D.phase === 'fight' ? '#ff6a4a' : '#ffd27a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(D.cx, D.cy, D.r, D.r * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = pulse * 0.25; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}
function drawNetDuelHud(game, now) {
  const D = netDuelState(game); if (!D) return;
  const title = `${ndName(game, D.a)}  vs  ${ndName(game, D.b)}`; text(title, VW / 2, 52, '#ffd27a', 9);
  if (D.phase === 'count') { const n = Math.ceil(D.t / 1000); text(n > 0 ? String(n) : 'FIGHT!', VW / 2, VH / 2 - 30, '#ffe9a8', 28); }
}

;
// ==== js/netparty.js ====
'use strict';
// THE PARTY in online co-op (net.js): quick chat, tougher fights for a bigger party, and reviving a friend by hand.
//   QUICK CHAT   , (comma) opens a little wheel of phrases; 1–8 says one (comma or Esc closes it). It never pauses the game.
//                What you say floats over your hero on every screen in the room for a few seconds, and lands in the log.
//   PARTY SIZE   with friends in your room, monsters take less from each blow (as if they had more health) and hit a little
//                harder, and drop more loot; everyone still gets the full EXP and gold for each kill.
//   REVIVE       stand beside a friend who is down and hold Enter: after a moment they are back on their feet at half health,
//                sooner than waiting it out. A ring fills over them while you hold.
// The HOST's game decides all three; guests send their phrase (ch) and their held Enter (rv) in their key messages.
const NPARTY = { show: 3500, keep: 12, hpPer: 0.6, hitPer: 0.15, lootPer: 0.25, reviveR: 28, reviveMs: 1500, reviveHp: 0.5 };
const NCHAT = ['Follow me!', 'Help!', 'Wait!', 'Over here!', 'Nice!', 'Thanks!', 'Go go go!', '*waves*'];

// ---- QUICK CHAT
// each world frame (main.js for the host, net.js for a guest), before anything else reads the keys: the wheel takes 1–8 for itself
function netChatKeys(game) {
  if (!game.net || game.menu || (typeof coopOn === 'function' && coopOn(game))) return false;   // (local co-op's Player 2 has the comma)
  const C = game.netChat = game.netChat || { open: false };
  const toggled = hit('Comma'); if (toggled) { C.open = !C.open; pressed.delete('Comma'); }   // (and on: a phrase or Esc in the same frame still counts)
  if (!C.open) return toggled;
  if (hit('Escape')) { C.open = false; pressed.delete('Escape'); return true; }
  for (let i = 0; i < NCHAT.length; i++) { const k = 'Digit' + (i + 1); if (hit(k)) { pressed.delete(k); C.open = false; netChatSay(game, i); return true; } }
  for (let i = 1; i <= 9; i++) pressed.delete('Digit' + i);   // (no spells or belt items while the wheel is up)
  return false;
}
function netChatSay(game, i) {
  const N = game.net; if (N.role === 'host') netChatHeard(game, 'h', i); else { N.sentAt = performance.now(); netApi(N.IN, { ch: i }).catch(() => {}); }
}
// the host keeps the latest phrases (N.chat, sent in the snapshot)
function netChatHeard(game, pid, i) {
  const N = game.net; if (!((i >= 0 && i < NCHAT.length) || (i >= NEMOTE.base && i < NEMOTE.base + NEMOTE.list.length))) return;   // (a phrase, or an emote: netquest.js)
  N.chat = (N.chat || []).filter(c => performance.now() - c.at < NPARTY.show); N.chatId = (N.chatId || 0) + 1;
  N.chat.push({ id: N.chatId, pid, i, at: performance.now() }); if (N.chat.length > NPARTY.keep) N.chat.shift();
  netChatLog(game, pid, i);
}
const netPidName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : netName(pid === 'h' ? N.host : (N.peers || {})[pid]); };
function netChatLog(game, pid, i) { logAdd(game, i >= NEMOTE.base ? `${netPidName(game, pid)} ${['waves', 'cheers', 'dances'][i - NEMOTE.base]}` : `${netPidName(game, pid)}: ${NCHAT[i]}`, '#cfe4ff'); }
// a guest keeps the phrases from the snapshot (with its own clock for how long each floats) and logs each new one once
function netChatFromSnap(game, s) {
  const N = game.net; N.chatSeen = N.chatSeen || 0; N.chatShown = (N.chatShown || []).filter(c => performance.now() - c.at < NPARTY.show);
  for (const c of s.chat || []) if (c.id > N.chatSeen) { N.chatSeen = c.id; N.chatShown.push({ pid: c.pid, i: c.i, at: performance.now() }); netChatLog(game, c.pid, c.i); }
}
// the wheel (screen space) and the speech bubbles (world space)
function drawNetChatWheel(game, now) {
  const C = game.netChat; if (!C || !C.open || !game.net) return;
  const x = 12, y = VH - 150; ctx.fillStyle = 'rgba(20,13,8,0.88)'; rrect(ctx, x, y, 132, 112, 6); ctx.fill(); ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 131, 111, 6); ctx.stroke();
  text('QUICK CHAT', x + 66, y + 9, '#8fd8ff', 7.5);
  NCHAT.forEach((s, i) => text(`${i + 1}  ${s}`, x + 10, y + 22 + i * 11, '#e8e2cf', 7, 'left'));
}
function netChatActor(game, w, pid) { const N = game.net; if (N.role === 'host') return pid === 'h' ? w.player : netGuestActor(w, pid); return w.actors.find(a => a.netWho === pid); }
// A speech bubble in the game's own style: a dark plate like the nameplates, a rim in the speaker's colour, light letters (the
// game's pixel text carries a dark outline, made for light letters on dark), the speaker's name above, just over their head.
// Drawn on the screen layer (main.js passes the camera) so the letters stay crisp instead of stretched by the world's zoom.
// One bubble per speaker (their latest phrase). Speakers side by side would cover each other, so their bubbles slide apart
// sideways in a row (kept centred on them) and each one's pointer runs down to its own speaker.
const NBUB = { size: 9, h: 17, pad: 7, gap: 4, name: 7, lift: 6 };
function drawNetChatBubbles(game, w, now, cam) {
  const N = game.net, latest = {}; if (!cam) return;
  for (const c of N.role === 'host' ? (N.chat || []) : (N.chatShown || [])) if (performance.now() - c.at < NPARTY.show) latest[c.pid] = c;
  const Zm = w.zoom || ZOOM, sx = x => (x - cam.x) * Zm, sy = y => (y - cam.y) * Zm, B = [];   // (world to screen)
  for (const c of Object.values(latest)) {
    const a = netChatActor(game, w, c.pid); if (!a) continue;
    if (c.i >= NEMOTE.base) { const ex = Math.round(sx(a.x)), ey = Math.round(sy(a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0))) - 20; ctx.save(); ctx.globalAlpha = Math.min(1, (NPARTY.show - (performance.now() - c.at)) / 400); drawNetEmote(c.i, ex, ey, performance.now() - c.at, a.marker || '#ffd27a'); ctx.restore(); continue; }   // (an emote plays over the hero instead: netquest.js)
    const s = NCHAT[c.i], who = netPidName(game, c.pid), tw = Math.round(Math.max(textW(s, NBUB.size) + NBUB.pad * 2, textW(who, NBUB.name) + 8)), cx = Math.round(sx(a.x));
    B.push({ c, a, s, who, tw, cx, x: cx - tw / 2, y: Math.round(sy(a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0)) - NBUB.lift - NBUB.h), col: a.marker || '#ffd27a' });
  }
  B.sort((p, q) => p.cx - q.cx);
  for (let i = 0; i < B.length;) {   // (each run of bubbles that would touch: laid out in a row, centred on its speakers)
    let j = i + 1; while (j < B.length && B[j].x < B[j - 1].x + B[j - 1].tw + NBUB.gap && Math.abs(B[j].y - B[j - 1].y) < NBUB.h + 12) { B[j].x = B[j - 1].x + B[j - 1].tw + NBUB.gap; j++; }
    if (j - i > 1) { const run = B.slice(i, j), want = run.reduce((t, b) => t + b.cx, 0) / run.length, got = (run[0].x + run[run.length - 1].x + run[run.length - 1].tw) / 2; for (const b of run) b.x += want - got; }
    i = j;
  }
  for (const b of B) {
    const age = performance.now() - b.c.at, bx = Math.round(b.x), by = b.y, mid = bx + b.tw / 2;
    ctx.save(); ctx.globalAlpha = Math.min(1, (NPARTY.show - age) / 400);
    const tip = Math.min(Math.max(b.cx, bx + 7), bx + b.tw - 7);
    ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(tip - 4, by + NBUB.h - 1); ctx.lineTo(tip + 4, by + NBUB.h - 1); ctx.lineTo(b.cx, by + NBUB.h + 6); ctx.fill();   // (the pointer, down to the speaker)
    ctx.fillStyle = 'rgba(24,16,10,0.92)'; rrect(ctx, bx, by, b.tw, NBUB.h, 4); ctx.fill();
    ctx.strokeStyle = b.col; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, b.tw - 1, NBUB.h - 1, 4); ctx.stroke();
    text(b.s, mid, by + NBUB.h / 2, '#fff6dc', NBUB.size);
    text(b.who, mid, by - 5, b.col, NBUB.name);   // (the name: the pixel text's own outline keeps it readable)
    ctx.restore();
  }
}

// ---- WHERE YOUR FRIENDS ARE: a friend off the edge of your screen gets an arrow at the edge, pointing at them, in their colour,
// with their name and how far away they are (in tiles). Screen layer (main.js passes the camera).
function drawNetPartyArrows(game, w, now, cam) {
  const N = game.net, me = w.player; if (!cam || !me) return;
  const others = N.role === 'host' ? netGuestList(game).map(G => netGuestActor(w, G.gid)).filter(Boolean) : w.actors.filter(a => a.kind === 'player' && a !== me && a.netWho);
  for (const a of others) {
    const x = (a.x - cam.x) * (w.zoom || ZOOM), y = (a.y - 14 - cam.y) * (w.zoom || ZOOM), m = 22, top = 34, bot = 104;   // (bot: clear of the skill bar and a boss's health bar)
    if (x > m && x < VW - m && y > top && y < VH - 22) continue;   // (on screen: no arrow)
    const cx = VW / 2, cy = (top + VH - bot) / 2, dx = x - cx, dy = y - cy, k = Math.min((VW / 2 - m) / Math.abs(dx || 1e-6), (dy < 0 ? cy - top : VH - bot - cy) / Math.abs(dy || 1e-6));
    const ex = cx + dx * k, ey = cy + dy * k, ang = Math.atan2(dy, dx), col = N.role === 'host' ? a.marker : (a.netWho === 'h' ? '#ffd27a' : a.marker || '#8fd8ff');
    const name = N.role === 'host' ? a.label : a.netWho === 'h' ? netName(N.host) : (a.label || 'Friend'), tiles = Math.round(Math.hypot(a.x - me.x, a.y - me.y) / T);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang); ctx.fillStyle = 'rgba(20,13,8,0.85)'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.restore();
    const lx = Math.max(40, Math.min(VW - 40, ex - Math.cos(ang) * 22)), ly = Math.max(16, Math.min(VH - 16, ey - Math.sin(ang) * 16));
    text(`${name} · ${tiles}`, lx, ly, col, 6.5);
    if (a.dead && Math.floor(now / 300) % 2) text('DOWN', lx, ly + 8, '#ff9a8a', 6.5);
  }
}

// ---- PARTY SIZE: tougher monsters and more loot with friends in the room (host only: combat.js and world.js ask)
const netPartyGuests = () => { const g = window.GAME; return g && g.net && g.net.role === 'host' ? Object.keys(g.net.guests).length : 0; };
function netPartyScale(att, def, dmg) {
  const n = netPartyGuests(); if (!n) return dmg;
  if (def.kind === 'monster' && !def.ally && att && att.kind !== 'monster') return Math.max(1, Math.round(dmg / (1 + NPARTY.hpPer * n)));   // (as if it had more health)
  if (att && att.kind === 'monster' && !att.ally && def.kind === 'player') return Math.max(1, Math.round(dmg * (1 + NPARTY.hitPer * n)));
  return dmg;
}
const netPartyLoot = () => 1 + NPARTY.lootPer * netPartyGuests();

// ---- REVIVE: each host frame (net.js netGuestInputs, for every friend who is down): anyone beside them holding Enter fills the ring
function netReviveTick(game, w, a, dt) {
  const N = game.net, helpers = [];
  const p = w.player; if (p && !p.dead && isDown('Enter') && Math.hypot(p.x - a.x, p.y - a.y) < NPARTY.reviveR) helpers.push(p);
  for (const G of Object.values(N.guests)) { if (G.gid === a.netGid || !(G.inp && G.inp.rv)) continue; const h = netGuestActor(w, G.gid); if (h && !h.dead && Math.hypot(h.x - a.x, h.y - a.y) < NPARTY.reviveR) helpers.push(h); }
  a.reviveHold = helpers.length ? (a.reviveHold || 0) + dt * helpers.length : Math.max(0, (a.reviveHold || 0) - dt * 2);
  if (a.reviveHold < NPARTY.reviveMs) return false;
  a.reviveHold = 0; Object.assign(a, { dead: false, dying: false, hp: Math.round(a.maxHp * NPARTY.reviveHp), mp: Math.round(a.maxMp * NPARTY.reviveHp), state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true);
  game.toast(`${a.label} is back on their feet, thanks to ${helpers.map(h => h === p ? netName(game.profile) : h.label).join(' and ')}!`, a.marker);
  return true;
}
// a guest is down nearby: Enter is for reviving, not talking (net.js asks before talk)
function netNearDowned(game, w) { const p = w.player; return !!p && w.actors.some(a => a !== p && a.kind === 'player' && a.dead && Math.hypot(a.x - p.x, a.y - p.y) < NPARTY.reviveR); }
// the ring over a fallen friend, and the prompt for whoever stands beside them (world space, every screen)
function drawNetRevive(game, w, now) {
  const me = w.player;
  for (const a of w.actors) {
    if (a.kind !== 'player' || !a.dead || a === me) continue;
    const y = a.y - 40, k = Math.min(1, (a.reviveHold || 0) / NPARTY.reviveMs);
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(a.x, y, 7, 0, Math.PI * 2); ctx.stroke();
    if (k > 0) { ctx.strokeStyle = '#8fffd0'; ctx.beginPath(); ctx.arc(a.x, y, 7, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    if (me && Math.hypot(me.x - a.x, me.y - a.y) < NPARTY.reviveR) text('Hold Enter to revive', a.x, y - 14, '#8fffd0', 7);
  }
}

;
// ==== js/netboss.js ====
'use strict';
// PARTY BOSS HUNTS in online co-op (net.js): while at least one friend is with the host out in the Wilds (not in town, not down a
// hole), a PARTY BOSS turns up every couple of minutes not far from the group: the region's toughest kind, a rank above the
// region, twice as big, with the wild bosses' fighting kit and health for the whole party. It never appears for someone alone.
// Beaten, it leaves a REWARD CHEST for everyone: each player (host and every friend there) gets their own card of the boss's
// kind, a piece of gear for their own class and gold, in their own save (a guest's share is a numbered reward, 'partyChest').
// If the party walks away from it for half a minute it slips off. The HOST's game runs it all.
const NBOSS = { first: 60000, every: 120000, near: 170, far: 1100, lose: 30000, hpBase: 10, hpPer: 6, gold: 400 };
function netBossTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host' || !w || !w.overworld || w.interior) return;
  const p = w.player, here = netGuestList(game).filter(G => { const a = netGuestActor(w, G.gid); return a && !a.dead; });
  let B = N.pboss && w.actors.includes(N.pboss) ? N.pboss : null;
  if (B && B.dead) { if (!B.netPaid) netBossPaid(game, w, B); N.pboss = null; N.pbT = NBOSS.every; return; }
  if (B) {   // the party walked off: it slips away
    const heroes = [p, ...here.map(G => netGuestActor(w, G.gid))], close = heroes.some(h => h && Math.hypot(h.x - B.x, h.y - B.y) < NBOSS.far);
    B.netLost = close ? 0 : (B.netLost || 0) + dt;
    if (B.netLost > NBOSS.lose) { B.remove = true; N.pboss = null; N.pbT = NBOSS.every; netDuelNews(game, `The party boss ${B.label} slipped away`); }
    return;
  }
  if (!here.length || !p || p.dead || inTown(p.x)) return;
  const R = REGIONS[regionIndexAt(p.x)]; if (!R || R.zone < 0) return;
  N.pbT = (N.pbT == null ? NBOSS.first : N.pbT) - dt; if (N.pbT > 0) return;
  N.pbT = NBOSS.every; netBossSpawn(game, w, R, here.length + 1);
}
function netBossSpawn(game, w, R, players) {
  const N = game.net, p = w.player, Z = ZONES[R.zone], pool = Z.mobs.filter(id => D.monsters[id] && SPECIES[id]); if (!pool.length) return;
  const sp = pool.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], rank = Math.min(9, Z.ranks[1] + 1);
  const side = Math.random() < 0.5 ? -1 : 1, q = findOpen(w, p.x + side * NBOSS.near, p.y + rand(-30, 30));
  const m = makeMonster(sp, rank, q.x, q.y);
  Object.assign(m, { boss: true, partyBoss: true, scale: 2, heavy: true, smart: true, home: { x: q.x, y: q.y }, region: regionIndexAt(q.x) }); giveWildKit(m);
  m.label = `Party Boss · ${SPECIES[sp].name}`;
  m.maxHp = m.hp = Math.round(m.maxHp * (NBOSS.hpBase + NBOSS.hpPer * players)); m.atk *= 1.5; m.def += rank * 2;
  w.actors.push(m); N.pboss = m;
  w.rings.push({ x: m.x, y: m.y, r: 60, t: 0, col: '#ffb84a' }); w.shake = Math.max(w.shake || 0, 6);
  netDuelNews(game, `A PARTY BOSS appears: ${SPECIES[sp].name}! Beat it together for a chest each`);
}
// the reward chest: one share for everyone who was there
function netBossPaid(game, w, B) {
  const N = game.net; B.netPaid = true;
  const chest = makeMapObject([3, 0, Math.round(B.x), Math.round(B.y)]); if (chest) { w.objects.push(chest); w._grid = null; openChest(w, chest); }
  const share = { sp: B.sp, tier: B.tier, gold: NBOSS.gold * (B.tier + 1), name: SPECIES[B.sp].name };
  netPartyChest(game, share);   // the host's own share
  for (const G of netGuestList(game)) if (netGuestActor(w, G.gid)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyChest', v: share }); }
  netDuelNews(game, `PARTY BOSS DEFEATED: ${share.name}! A reward chest for everyone`);
  netPqEvent(game, 'pboss');   // (a party contract, netquest.js)
}
// one player's share of the chest, on their own save (the host's at once; a guest's when it arrives)
function netPartyChest(game, S) {
  const pr = game.profile, rp = game.refreshPlayer;
  game.pickup({ kind: 'card', item: makeCard(S.sp, S.tier), force: true });
  game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), S.tier, pr.cls) });
  pr.gold = (pr.gold || 0) + S.gold; bumpStat('partyBosses');
  game.toast(`Party chest: a ${RANKS[S.tier]} card, gear and ${S.gold} G`, '#ffd23f'); logAdd(game, `Party boss ${S.name} beaten`, '#ffd23f');
  game.save(); if (rp) game.refreshPlayer = rp;
}

;
// ==== js/netquest.js ====
'use strict';
// PARTY QUESTS, SPECTATING AND EMOTES in online co-op (net.js).
//   PARTY QUESTS  whenever friends are in the room, three shared contracts are up for the whole party ("Together, defeat 20
//                 monsters", "Beat a party boss", ...). Anyone's kill or chest counts. A finished one pays every player there in
//                 their own save (gold, Summon Coins, a quarter of a level's EXP; a guest's share is the numbered reward
//                 'partyQuest') and a fresh one takes its place. Everyone sees a small PARTY tracker. The host keeps them (N.pq).
//   SPECTATE      a guest who is down watches a friend instead of their own fallen hero; ← → switches whom.
//   EMOTES        . (period) opens a wheel: 1 Wave, 2 Cheer, 3 Dance. A little animated pixel glyph plays over your hero on every
//                 screen (sent like quick chat: an emote is a chat entry numbered from NEMOTE.base).
const NPQ = { gold: 700, coins: 2, exp: 0.25, keep: 3 };
const NPQ_KINDS = [
  { kind: 'kill', need: 20, text: n => `Defeat ${n} monsters` },   // (short: they fit the tracker)
  { kind: 'elite', need: 8, text: n => `Defeat ${n} rank D+` },
  { kind: 'pboss', need: 1, text: () => 'Beat a party boss' },
  { kind: 'chest', need: 2, text: n => `Open ${n} chests` },
  { kind: 'mini', need: 1, text: () => 'Beat a mini boss' },
];
// the host's contracts: three different ones, refilled as they finish
function netPqFill(N) {
  N.pq = N.pq || [];
  while (N.pq.length < NPQ.keep) {
    const free = NPQ_KINDS.filter(K => !N.pq.some(q => q.kind === K.kind)), K = pick(free.length ? free : NPQ_KINDS);
    N.pq.push({ id: (N.pqSeq = (N.pqSeq || 0) + 1), kind: K.kind, need: K.need, have: 0, text: K.text(K.need) });
  }
}
// something happened in the host's world with friends there (world.js kills, props.js chests, netboss.js)
function netPqEvent(game, kind, info = {}) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !w || !netGuestList(game).some(G => netGuestActor(w, G.gid))) return;
  netPqFill(N);
  for (const q of N.pq) {
    const hit = q.kind === kind || (q.kind === 'elite' && kind === 'kill' && (info.tier || 0) >= 2) || (q.kind === 'mini' && kind === 'kill' && info.mini);
    if (!hit || q.have >= q.need) continue;
    q.have++; if (q.have < q.need) continue;
    const share = { text: q.text, gold: NPQ.gold, coins: NPQ.coins, exp: NPQ.exp };   // done: everyone there is paid
    netPqPaid(game, share);
    for (const G of netGuestList(game)) if (netGuestActor(w, G.gid)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'partyQuest', v: share }); }
  }
  const before = N.pq.length; N.pq = N.pq.filter(q => q.have < q.need); if (N.pq.length < before) netPqFill(N);
}
// one player's pay for a finished party quest, on their own save (a guest's EXP goes through their own level-up)
function netPqPaid(game, S) {
  const pr = game.profile; pr.gold = (pr.gold || 0) + S.gold; pr.coins = (pr.coins || 0) + S.coins;
  const exp = Math.round(expNeed(pr.lv || 1) * S.exp);
  if (game.net && game.net.role === 'guest') netGainExp(game, exp); else game.gainExp(exp);
  game.toast(`PARTY QUEST DONE: ${S.text}! +${S.gold} G, +${S.coins} coins, +${exp} EXP`, '#8fffd0'); logAdd(game, `Party quest done: ${S.text}`, '#8fffd0');
  bumpStat('partyQuests'); game.save();
}
// the tracker: under the party's small bars on the right
function drawNetPq(game, w, now) {
  const N = game.net; if (!N) return;
  const list = N.role === 'host' ? (netGuestList(game).length ? N.pq || [] : []) : N.pqShown || []; if (!list.length) return;
  const bars = N.role === 'host' ? Math.max(0, netGuestList(game).length - 1) : w.actors.filter(a => a.kind === 'player' && a !== w.player && a.netWho && a.netWho !== 'h').length;
  const x = VW - 112, y0 = 84 + bars * 16 + 4;
  ctx.fillStyle = 'rgba(20,13,8,0.78)'; rrect(ctx, x, y0, 106, 12 + list.length * 11, 3); ctx.fill();
  text('PARTY QUESTS', x + 53, y0 + 6, '#8fffd0', 6.5);
  list.forEach((q, i) => { const y = y0 + 16 + i * 11, done = q.have >= q.need; text(q.text.length > 26 ? q.text.slice(0, 25) + '…' : q.text, x + 4, y, done ? '#8fffd0' : '#e8e2cf', 5.8, 'left'); text(`${q.have}/${q.need}`, x + 102, y, '#ffd27a', 5.8, 'right'); });
}

// ---- SPECTATE: a downed guest's camera follows a living friend (main.js asks for the target)
function netSpectateTarget(game, w) {
  const N = game.net, me = w.player; if (!N || N.role !== 'guest' || !me || !me.dead) return null;
  const alive = w.actors.filter(a => a.kind === 'player' && a !== me && !a.dead && a.netWho); if (!alive.length) return null;
  N.specIdx = ((N.specIdx || 0) % alive.length + alive.length) % alive.length; return alive[N.specIdx];
}
function netSpectateKeys(game, w) {   // (net.js netGuestFrame, while down)
  const N = game.net; if (!w.player || !w.player.dead) return;
  if (hit('ArrowRight', 'KeyD')) N.specIdx = (N.specIdx || 0) + 1; if (hit('ArrowLeft', 'KeyA')) N.specIdx = (N.specIdx || 0) - 1;
}
function drawNetSpectate(game, w) {
  const t = netSpectateTarget(game, w); if (!t) return;
  const name = t.netWho === 'h' ? netName(game.net.host) : t.label || 'Friend';
  text(`Watching ${name} · ← → switch`, VW / 2, 134, '#cfe4ff', 8);
}

// ---- EMOTES: . opens the wheel; 1–3 plays one (an emote rides the quick-chat path as entry NEMOTE.base + n)
const NEMOTE = { base: 100, list: ['Wave', 'Cheer', 'Dance'] };
function netEmoteKeys(game) {
  if (!game.net || game.menu || (typeof coopOn === 'function' && coopOn(game))) return false;
  const E = game.netEmote = game.netEmote || { open: false }, C = game.netChat;
  const toggled = hit('Period'); if (toggled) { E.open = !E.open; pressed.delete('Period'); if (E.open && C) C.open = false; }
  if (!E.open) return toggled;
  if (hit('Escape')) { E.open = false; pressed.delete('Escape'); return true; }
  for (let i = 0; i < NEMOTE.list.length; i++) { const k = 'Digit' + (i + 1); if (hit(k)) { pressed.delete(k); E.open = false; netChatSay(game, NEMOTE.base + i); return true; } }
  for (let i = 1; i <= 9; i++) pressed.delete('Digit' + i);
  return false;
}
function drawNetEmoteWheel(game) {
  const E = game.netEmote; if (!E || !E.open || !game.net) return;
  const x = 12, y = VH - 104; ctx.fillStyle = 'rgba(20,13,8,0.88)'; rrect(ctx, x, y, 100, 52, 6); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 99, 51, 6); ctx.stroke();
  text('EMOTES', x + 50, y + 9, '#ffd27a', 7.5);
  NEMOTE.list.forEach((s, i) => text(`${i + 1}  ${s}`, x + 10, y + 22 + i * 10, '#e8e2cf', 7, 'left'));
}
// the little animation over the hero (screen layer: netparty.js draws an emote entry with this instead of a speech bubble)
function drawNetEmote(i, cx, by, age, col) {
  const t = age / 1000, k = i - NEMOTE.base;
  ctx.fillStyle = 'rgba(24,16,10,0.88)'; rrect(ctx, cx - 18, by - 6, 36, 22, 5); ctx.fill();   // (a small dark plate, like the speech bubbles, so it reads on any ground)
  ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, cx - 17.5, by - 5.5, 35, 21, 5); ctx.stroke();
  if (k === 0) {   // Wave: a little figure waving its arm, side to side
    text(Math.floor(t * 4) % 2 ? 'o/' : '\\o', cx, by + 6, col, 12);
  } else if (k === 1) {   // Cheer: arms up, hopping, sparks around it
    const hop = Math.abs(Math.sin(t * 9)) * 6; text('\\o/', cx, by + 6 - hop, col, 12);
    for (let s = 0; s < 3; s++) { const a = t * 4 + s * 2.1; text('✦', cx + Math.cos(a) * 16, by + 2 + Math.sin(a) * 7 - hop, '#ffe9a8', 7); }
  } else {   // Dance: swaying, with notes rising
    const sway = Math.sin(t * 7) * 5; text(Math.floor(t * 3) % 2 ? '~o~' : '\\o/', cx + sway, by + 6, col, 11);
    for (let s = 0; s < 2; s++) { const u = (t * 0.9 + s * 0.5) % 1; text(s ? '♫' : '♪', cx + (s ? 12 : -12) + Math.sin(u * 6) * 3, by - u * 16, '#cfe4ff', 8); }
  }
}

;
// ==== js/netfarm.js ====
'use strict';
// THE SHARED FARM AND HOME VISITS in online co-op (net.js).
//   FARM HELP    a friend in the host's town presses Enter on one of the host's plots or farm animals: the HOST's game does the
//                work on the host's own save, as if the host had pressed it there. Rough ground is tilled; tilled soil (and the empty tilled plots beside it in the row) is planted
//                with the host's most plentiful seed (no menu); a growing crop is watered (a helper brings their own can, so the host's
//                stays full); a ripe one is harvested into the host's bag; a hungry animal is fed from the host's crops, a ready one
//                collected. Everyone hears what was done.
//   THE FARM     each friend sees the host's fields (drawFarm with the host's save), not their own.
//   HOME VISITS  inside the host's home a friend's Enter on the storage chest or the stove opens THEIR OWN storage and kitchen.
const NFARM = { reach: 26 };
// the guest's Enter (net.js netGuestTalk): true when it was meant for the farm or the home
function netFarmTalk(game, w) {
  const N = game.net, p = w.player;
  if (w.home) {   // the host's home: its chest and stove serve the friend's own save
    let f = null, bd = 24; for (const o of w.homeFeats || []) if (o.kind === 'chest' || o.kind === 'stove') { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; f = o; } }
    if (!f) return false;
    game.openMenu(f.kind === 'chest' ? storageMenu() : kitchenMenu()); return true;
  }
  if (nearCamp(w, 'fire')) { game.openMenu(campfireMenu()); return true; }   // the town's campfire and pantry, on the friend's own save (a roast is shared: netplay.js)
  if (nearCamp(w, 'chest')) { game.openMenu(pantryMenu()); return true; }
  if (!w.overworld || w.interior || !inTown(p.x) || nearPlot(w) < 0) return false;
  N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack, fm: 1 }).catch(() => {}); return true;
}
// a yard animal ask (after the town folk had nothing to say): the host checks for one by the friend
function netFarmAnimal(game, w) {
  const N = game.net; if (!w.overworld || w.interior || !inTown(w.player.x)) return false;
  N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack, fm: 1 }).catch(() => {}); return true;
}
// the host's game: friend gid pressed Enter on the farm
function netFarmHelp(game, gid) {
  const N = game.net, w = game.world, a = w && netGuestActor(w, gid); if (!a || a.dead || !w.overworld || w.interior || !inTown(a.x)) return;
  const pr = game.profile, F = farmer(pr), who = N.guests[gid] ? netName(N.guests[gid].prof) : 'A friend', said = [], toast = game.toast, me = w.player, near = w.yardNear;
  game.toast = (s, c) => said.push(s);   // (what was done is told to everyone, with the friend's name)
  w.player = a;
  try {
    const i = nearPlot(w);
    if (i >= 0) {
      const P = farmOf(pr)[i];
      if (P && P.tilled && !P.crop && !plotLocked(pr, i) && plotOpen(pr, i)) netFarmPlant(game, i);
      else { const can = F.water; F.water = Math.max(1, can); plotInteract(game, i); F.water = can; if (game.menu && game.menu.type === 'plant') game.closeMenu(); }
    } else {
      let A = null, bd = YARD.reach; for (const B of w.animals || []) { if (!B.farm || !B.yardKey) continue; const d = Math.hypot(B.x - a.x, B.y - a.y); if (d < bd) { bd = d; A = B; } }
      if (A) { w.yardNear = A; yardTend(game, w); }
    }
  } catch (e) { console.warn('co-op farm', e); }
  finally { w.player = me; w.yardNear = near; game.toast = toast; }
  if (!said.length) return;
  N.hostT = 0;   // (the host's save goes out with the next snapshot, so the friend sees the field change at once)
  netDuelNews(game, `${who}: ${(said.find(s => /^Harvested/.test(s)) || said[said.length - 1]).replace(/ · can \d+\/\d+/, '')}`);   // (a harvest line wins over a Prize Crop or level message after it: farmrow.js)   // (the host's can is untouched)
}
// tilled soil and a friend's Enter: the host's most plentiful seed goes in (updatePlant without its menu)
function netFarmPlant(game, i) {
  const pr = game.profile, seeds = seedIds(pr).sort((x, y) => itemCount(pr, y) - itemCount(pr, x)), id = seeds[0];
  if (!id) { game.toast('No seeds in the host’s bag: the Grocer sells them', '#ffd27a'); return; }
  if (typeof plantRow === 'function') { plantRow(game, i, id); return; }   // (the whole row, like R in the host's seed list: home.js)
  addItem(pr, id, -1);
  const fresh = farmOf(pr)[i] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; fertilize(pr, fresh);
  farmXp(game, 2); game.save();
  const c = plotCentre(i); game.world.rings.push({ x: c.x, y: c.y, r: 16, t: 0, col: '#8fffb0' });
  game.toast(`Planted ${ITEMS[ITEMS[id].crop].name} on the host’s farm`, '#8fffb0');
}
// a friend's screen shows the host's fields and yard (the host's save in place of their own while it is drawn)
{
  const withHost = (fn, args) => { const N = window.GAME && GAME.net, mine = GAME.profile; if (!N || N.role !== 'guest' || !N.host) return fn(...args); GAME.profile = N.host; try { return fn(...args); } finally { GAME.profile = mine; } };
  const df = drawFarm; drawFarm = (...args) => withHost(df, args);
}

;
// ==== js/netdungeon.js ====
'use strict';
// CO-OP DUNGEON RUNS AND THE TOWER CLIMB in online co-op (net.js). Friends already follow the host down black holes, into Survival
// Rifts, raids and the Abyss Tower, and see the same timer and floor banner. This makes them real party runs:
//   SHARES     a rift survived, a raid beaten or a tower floor cleared pays every friend there in their own save, as if they had
//              run it alone (a numbered reward, 'dungeon'): the rift's rare card, gear for their own class and EXP; the raid's haul
//              by their own raid record (the full haul once a day); a tower floor's coins (and a card on boss floors) the first
//              time THEY clear it, so a friend climbs their own best with you.
//   HARDER     a bigger party meets more: the rift sends extra monsters, and each tower floor holds half as many again per friend
//              (boss floors keep their one Warden, who is tougher through the party's health scaling, netparty.js).
//   BREATHERS  between tower floors every friend heals too, like the host.
const NDUN = { riftMore: 0.5, towerMore: 0.5, towerCap: 2 };
const netDunHere = game => { const w = game.world; return netGuestList(game).filter(G => { const a = netGuestActor(w, G.gid); return a; }); };
function netDungeonShare(game, v) {
  if (netDunHere(game).length) bumpStat('coopRuns');   // (a party stat: netsocial.js)
  for (const G of netDunHere(game)) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'dungeon', v }); }
}
// one friend's share, on their own save (net.js netRewards)
function netDungeonPaid(game, v) {
  const pr = game.profile, Z = ZONES[v.zone] || ZONES[0], pool = Z.mobs.filter(id => D.monsters[id]);
  if (v.kind === 'rift') {
    const rank = Math.min(9, Z.ranks[1] + 1);
    game.pickup({ kind: 'card', item: makeCard(pick(pool), rank) }); game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rank, pr.cls) });
    if (Math.random() < 0.3) { pr.coins = (pr.coins || 0) + 1; }
    netGainExp(game, killExp(Z.ranks[1]) * (10 + v.kills)); questEvent(game, 'rift');
    game.toast(`RIFT SURVIVED TOGETHER! ${v.kills} kills: a rare card and gear are yours`, '#ffd23f'); logAdd(game, 'Survival Rift cleared with friends', '#ffd23f');
  } else if (v.kind === 'tower') {
    const T2 = towerOf(pr), f = v.floor;
    if (f <= T2.best) { game.toast(`Floor ${f} cleared together (your best is ${T2.best})`, TOWER.col); return; }
    T2.best = f; const coins = 1 + Math.floor(f / TOWER.boss); pr.coins = (pr.coins || 0) + coins; seasonGain(game, TOWER.seasonPts);
    if (towerBoss(f)) { game.pickup({ kind: 'card', item: makeCard(pick(pool), Math.min(9, towerRank(f) + 1)) }); game.toast(`FLOOR ${f} CLEARED · your new best · +${coins} coins and a card`, '#ffd23f'); }
    else game.toast(`Floor ${f} cleared · your new best · +${coins} coin${coins > 1 ? 's' : ''}`, TOWER.col);
    logAdd(game, `Abyss Tower: Floor ${f} with friends`, TOWER.col);
  } else if (v.kind === 'raid') {
    const R = raidOf(v.id); if (!R) return;
    const S = raidState(pr), s = S[R.id] || (S[R.id] = { clears: 0 }), first = !s.clears, today = dayNo(), full = s.day !== today;
    s.clears++; s.best = s.best ? Math.min(s.best, v.ms) : v.ms; if (full) s.day = today;
    const k = full ? 1 : RAID.again, i = RAIDS.indexOf(R), gold = Math.round(RAID.gold * (1 + i * 0.5) * k);
    pr.gold = (pr.gold || 0) + gold; pr.coins = (pr.coins || 0) + Math.round(RAID.coins * k);
    if (full) {
      const tier = first || Math.random() < RAID.sssPlus ? 9 : 8;
      game.pickup({ kind: 'card', item: makeCard(R.sp, tier), force: true });
      for (let n = 0; n < 2; n++) game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 8, pr.cls) });
      game.toast(`${R.name} FALLS! Your share: its card (${RANKS[tier]}), two SSS pieces and ${gold.toLocaleString('en-US')} G`, '#ffd23f');
    } else game.toast(`${R.name} falls again: ${gold.toLocaleString('en-US')} G (your full haul returns tomorrow)`, '#ffd23f');
    netGainExp(game, killExp(9) * 40); logAdd(game, `Raid: ${R.name} beaten with friends`, '#ffd23f');
  }
  bumpStat('coopRuns'); game.net.profDirty = true;
}
// the host's side: each run's pay also goes to the friends there, and the runs grow with the party
{
  const rr = riftReward, tc = towerCleared, rd = raidReward, tf = towerFloor, rs = riftSpawn;
  riftReward = (game, w) => { rr(game, w); netDungeonShare(game, { kind: 'rift', zone: w.rift.zone, kills: w.rift.kills }); };
  raidReward = (game, w, R) => { rd(game, w, R); netDungeonShare(game, { kind: 'raid', id: R.id, ms: Math.round(performance.now() - w.rift.start) }); };
  towerCleared = (game, w) => {
    tc(game, w);
    for (const G of netDunHere(game)) { const a = netGuestActor(w, G.gid); if (a && !a.dead) { a.hp = Math.min(a.maxHp, a.hp + a.maxHp * TOWER.heal); a.mp = Math.min(a.maxMp, a.mp + a.maxMp * TOWER.heal); } }
    netDungeonShare(game, { kind: 'tower', floor: w.rift.floor, zone: w.rift.zone });
  };
  towerFloor = (game, w) => {
    tf(game, w); const n = netPartyGuests(), Rf = w.rift;
    if (n && !towerBoss(Rf.floor)) Rf.left = Math.min(TOWER.maxMon * NDUN.towerCap, Math.round(Rf.left * (1 + NDUN.towerMore * n)));
  };
  riftSpawn = w => { rs(w); const n = netPartyGuests(); if (n && Math.random() < NDUN.riftMore * n) rs(w); };
}

;
// ==== js/netpets.js ====
'use strict';
// GUEST PETS AND PARTNERS in online co-op (net.js): each friend's own hound, wolf, drake and hero partner come along into the
// host's world and fight beside THEIR hero (built from the friend's save, with its stats, card and level). The host's game runs
// them like its own (a.netOf = the friend's id). They never touch the host's companions or either save: if one falls it only rests
// and comes back to its friend after a while (a hero partner's fall is never for good here).
const NPET = { check: 1000, rest: 20000 };
const netPetsOf = (w, gid) => w.actors.filter(a => a.netOf === gid && !a.remove);
// the host's world frame (net.js netHostTick): bring each friend's companions, and drop any whose friend is not here
function netPetsTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host' || !w || !netShareable(w) || game.scene === 'arena') return;
  if ((N.petT = (N.petT || 0) - dt) > 0) return; N.petT = NPET.check;
  const now = performance.now(); N.petRest = N.petRest || {};
  w.actors = w.actors.filter(a => !a.netOf || (a.owner && w.actors.includes(a.owner) && !a.owner.remove && N.guests[a.netOf]));
  for (const G of netGuestList(game)) {
    const ga = netGuestActor(w, G.gid); if (!ga || ga.dead) continue;
    netPetsSpawn(game, w, G, ga, ['pet', 'wolf', 'drake', 'hero'].filter(k => (N.petRest[G.gid + ':' + k] || 0) > now));   // (one that fell rests; the others still come)
  }
}
// spawn what the friend has and is not already out (spawnDog and spawnPartner read the friend's save for that moment)
function netPetsSpawn(game, w, G, ga, resting = []) {
  const mine = game.profile, all = w.actors, had = new Set(netPetsOf(w, G.gid).map(a => a.netPartner ? 'hero' : a.petKind || 'pet').concat(resting));
  if (['pet', 'wolf', 'drake', 'hero'].every(k => had.has(k) || (k === 'hero' ? !(G.prof.partner && !G.prof.partner.dead) : !G.prof[k] || G.prof[k].dead))) return;
  w.actors = all.filter(a => !a.heroPartner);   // (spawnPartner looks for any partner already out: the host's must not count)
  let made = [];
  game.profile = G.prof;
  try { spawnDog(w, ga); made = w.actors.filter(a => !all.includes(a)); }
  catch (e) { console.warn('co-op pets', e); }
  finally { game.profile = mine; w.actors = all.concat(made); }
  for (const a of made) {
    const k = a.heroPartner ? 'hero' : a.petKind || 'pet';
    if (had.has(k)) { a.remove = true; continue; }
    a.netOf = G.gid;
    if (a.heroPartner) { a.heroPartner = false; a.netPartner = G.prof.partner.id; a.netPaint = G.prof.partner.paint; a.label = G.prof.partner.name; }   // (netPaint: their colours, relayed on, partnerstyle.js)   // (not the host's partner: none of its record or its fall)
  }
  w.actors = w.actors.filter(a => !a.remove);
}
// one of them fell in the host's world (combat.js kill): it rests, then comes back
function netPetDown(world, a) {
  setAnim(a, 'die'); a.remove = true; const N = window.GAME && GAME.net;
  floatText(world, a.x, a.y - 30, `${a.label || 'A friend’s partner'} needs a rest`, '#ff9a8a', 8);
  if (N && N.role === 'host') { N.petRest = N.petRest || {}; N.petRest[a.netOf + ':' + (a.netPartner ? 'hero' : a.petKind || 'pet')] = performance.now() + NPET.rest; }
}
// over its head: its name (for a partner) and its health
function drawNetPetBars(a, y) {
  const top = y - (a.h || 26) * (a.scale || 1) - 5, w = 22, f = Math.max(0, a.hp / a.maxHp);
  if (a.label) text(a.label, a.x, top - 7, a.owner && a.owner.marker || '#8fd8ff', 6.5);
  drawMiniCapsule(a.x, top - 3, w + 2, f);   // (the companions' capsule: world.js)
}

;
// ==== js/netplay.js ====
'use strict';
// FRIENDS START RUNS, FISHING AND COOKING TOGETHER, AND LOOT ROLLS in online co-op (net.js).
//   RUNS        a friend can open the Abyss Tower (U) or the Raid Herald's list themselves. Choosing one asks the host ("Lady
//               Mirabel wants to climb the Abyss Tower from Floor 6. Go in together?"); on Y the whole party goes in.
//   FISHING     anyone fishing while a friend fishes too gets a party bonus on each catch: a quarter more gold per friend and an
//               extra fish. A small "Fishing" plate shows over everyone at it.
//   FEAST       whoever roasts something at a campfire shares it: every other player by that fire gets the same snack buff in
//               their own save. Friends use the town campfires and pantries like their own (netfarm.js opens them).
//   LOOT ROLLS  a rare card or piece of gear (rank A and up) that falls with friends near goes up for a roll instead of to whoever
//               is closest: K NEED, ; PASS (L is block), ten seconds. The highest roll among NEED wins; if everyone passes, the nearest keeps it.
const NPLAY = { askMs: 20000, fishGold: 0.25, feastR: 90, rollTier: 5, rollR: 260, rollMs: 10000 };
const npName = (game, pid) => { const N = game.net; if (N.role === 'host') return pid === 'h' ? netName(game.profile) : netName((N.guests[pid] || {}).prof); return pid === N.gid ? netName(game.profile) : pid === 'h' ? netName(N.host) : netName((N.peers || {})[pid]); };
const npMe = game => game.net.role === 'host' ? 'h' : game.net.gid;
// a message to the host (straight in when you are the host)
function netPlaySend(game, m) { const N = game.net; if (N.role === 'host') netPlayMsg(game, 'h', m); else { N.sentAt = performance.now(); netApi(N.IN, { cx: m }).catch(() => {}); } }
function netPlayMsg(game, from, m) {   // (net.js in-poll: a guest's i.cx)
  const N = game.net; if (!m || !m.t) return;
  if (m.t === 'run') netRunAsked(game, from, m);
  else if (m.t === 'fish') { N.fishers = N.fishers || {}; if (m.on) N.fishers[from] = true; else delete N.fishers[from]; }
  else if (m.t === 'feast') netFeast(game, from, m.id);
  else if (m.t === 'rv') { const R = N.roll; if (R && R.id === m.id && R.who.includes(from)) R.votes[from] = !!m.need; }
}
// each host world frame (net.js netHostTick)
function netPlayTick(game, w, dt) {
  const N = game.net, now = performance.now();
  if (N.runAsk && now - N.runAsk.at > NPLAY.askMs) { netDuelNews(game, `${npName(game, N.runAsk.from)}'s run request ran out`); N.runAsk = null; }
  if (N.runAsk && !N.runAsk.open && !game.menu) { N.runAsk.open = true; game.openMenu({ type: 'nrunask', t: 0 }); }
  if (N.fishers) for (const k of Object.keys(N.fishers)) if (k === 'h' ? !(game.menu && game.menu.type === 'tlfish') : !N.guests[k]) delete N.fishers[k];   // (the host's world runs only when no window is up: not fishing)
  netRollTick(game, w);
  netFriendTitles(game, dt);   // (netsocial.js)
}

// ---- RUNS: a friend's choice in the tower or raid list goes to the host as a request
const netRunName = m => m.k === 'home' ? `a visit to ${m.who || 'a friend'}'s home` : m.k === 'tower' ? `the Abyss Tower from Floor ${m.f}` : `the raid on ${(raidOf(m.id) || { name: 'a raid boss' }).name}`;
{
  const et = enterTower, er = enterRaid, guest = game => game.net && game.net.role === 'guest';
  enterTower = (game, f) => { if (!guest(game)) return et(game, f); netPlaySend(game, { t: 'run', k: 'tower', f }); game.toast(`Asked the host to start ${netRunName({ k: 'tower', f })}`, '#8fd8ff'); };
  enterRaid = (game, R) => { if (!guest(game)) return er(game, R); netPlaySend(game, { t: 'run', k: 'raid', id: R.id }); game.toast(`Asked the host to start ${netRunName({ k: 'raid', id: R.id })}`, '#8fd8ff'); };
}
function netRunAsked(game, from, m) {
  const N = game.net, w = game.world;
  if (!w || !w.overworld || w.interior || w.cave || w.rift || N.runAsk) { netDuelNews(game, `${npName(game, from)} wants to start ${netRunName(m)}, but the host can't go right now`); return; }
  N.runAsk = { from, k: m.k, f: m.f, id: m.id, who: npName(game, from), at: performance.now() };
  netDuelNews(game, m.k === 'home' ? `${npName(game, from)} invites the party into their home` : `${npName(game, from)} wants to start ${netRunName(m)}`);
}
function updateNetRunAsk(game, m, dt) {
  const N = game.net, A = N && N.runAsk; m.t += dt; if (!A) { game.closeMenu(); return; }
  if (hit('KeyY', 'Enter')) {
    game.closeMenu(); N.runAsk = null; netDuelNews(game, `The party goes into ${netRunName(A)}!`);
    if (A.k === 'home') netEnterFriendHome(game, A.from);   // (netsocial.js)
    else if (A.k === 'tower') enterTower(game, Math.max(1, A.f | 0)); else { const R = raidOf(A.id); if (R) enterRaid(game, R); }
  } else if (hit('KeyN', 'Escape')) { game.closeMenu(); N.runAsk = null; netDuelNews(game, `The host turned down ${netRunName(A)} for now`); }
}
function drawNetRunAsk(game, m, now) {
  const A = game.net && game.net.runAsk; if (!A) return;
  ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(40,26,17,0.94)'; rrect(ctx, VW / 2 - 170, 130, 340, 74, 8); ctx.fill(); ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 169.5, 130.5, 339, 73, 8); ctx.stroke();
  text(A.k === 'home' ? `${npName(game, A.from)} invites you to` : `${npName(game, A.from)} wants to start`, VW / 2, 148, '#e8e2cf', 9);
  text(netRunName(A), VW / 2, 163, '#ffe9a8', 10);
  text(`Y: go in together · N: not now   (${Math.max(0, Math.ceil((NPLAY.askMs - (performance.now() - A.at)) / 1000))}s)`, VW / 2, 186, '#8fd8ff', 8);
}

// ---- FISHING TOGETHER
const netFishMates = game => { const N = game.net; if (!N) return 0; const list = N.role === 'host' ? Object.keys(N.fishers || {}) : (N.snap && N.snap.fsh) || []; return list.filter(k => k !== npMe(game)).length; };
{
  const uf = updateFish, cf = catchFish;
  updateFish = (game, m, dt) => {
    const N = game.net; if (N && !m.netOn) { m.netOn = true; netPlaySend(game, { t: 'fish', on: 1 }); }
    if (N && N.role === 'guest') netGuestPoll(game, dt);   // (a guest's snapshots keep coming while the fishing window is up: who else is at it)
    uf(game, m, dt);
    if (N && game.menu !== m) netPlaySend(game, { t: 'fish', on: 0 });
  };
  catchFish = (game, m) => {
    cf(game, m); const n = netFishMates(game); if (!n || !m.fish) return;
    const pr = game.profile, more = Math.round(m.gold * NPLAY.fishGold * n); pr.gold = (pr.gold || 0) + more; m.gold += more; addItem(pr, 'fish', 1); game.save();
    game.toast(`Fishing together (${n + 1} at it): +${more} G and an extra fish`, '#9fd8ff');
  };
}
function drawNetFishers(game, w, cam) {
  const N = game.net; if (!N || !cam) return;
  const list = N.role === 'host' ? Object.keys(N.fishers || {}) : (N.snap && N.snap.fsh) || [];
  for (const pid of list) {
    if (pid === npMe(game)) continue; const a = netChatActor(game, w, pid); if (!a) continue;
    const x = Math.round((a.x - cam.x) * (w.zoom || ZOOM)), y = Math.round((a.y - (a.h || 26) * (a.scale || 1) - (a.z || 0) - cam.y) * (w.zoom || ZOOM)) - 12;
    ctx.fillStyle = 'rgba(30,20,13,0.85)'; rrect(ctx, x - 22, y - 6, 44, 12, 4); ctx.fill(); text('Fishing', x, y, '#9fd8ff', 6.5);
  }
}

// ---- THE CAMPFIRE FEAST: what one roasts, everyone by the fire tastes
{
  const uc = updateCampfire;
  updateCampfire = (game, m) => {
    const R = CAMPFIRE_RECIPES[m.cur], had = R ? itemCount(game.profile, R.out) : 0; uc(game, m);
    if (game.net && R && itemCount(game.profile, R.out) > had) netPlaySend(game, { t: 'feast', id: R.out });
  };
}
function netFeast(game, from, id) {
  const N = game.net, w = game.world, F = MEAL_FX[id]; if (!w || !F) return;
  const cook = from === 'h' ? w.player : netGuestActor(w, from); if (!cook) return;
  const fire = campSpots().map(S => S.fire).find(f => Math.hypot(cook.x - f.x, cook.y - f.y) < 40); if (!fire) return;
  const near = a => a && Math.hypot(a.x - fire.x, a.y - fire.y) < NPLAY.feastR, who = npName(game, from), v = { id, from: who };
  let n = 0;
  if (from !== 'h' && near(w.player)) { netFeastGot(game, v); n++; }
  for (const G of netGuestList(game)) if (G.gid !== from && near(netGuestActor(w, G.gid))) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'feast', v }); n++; }
  if (n) { netStatTo(game, from, 'feasts'); w.rings.push({ x: fire.x, y: fire.y, r: NPLAY.feastR * 0.6, t: 0, col: '#ffb060' }); netDuelNews(game, `${who} shared ${ITEMS[id].name} round the campfire: ${F.name} for ${n} friend${n > 1 ? 's' : ''}`); }
}
function netFeastGot(game, v) {   // (the host's own, or a guest's numbered reward 'feast')
  const pr = game.profile, F = MEAL_FX[v.id]; if (!F) return;
  pr[F.slot] = { id: v.id, ms: F.dur };
  if (game.net.role === 'guest') game.net.profDirty = true; else game.refreshPlayer();
  game.toast(`${v.from} shared ${ITEMS[v.id].name}: ${F.name} for ${Math.round(F.dur / 60000)} min (${mealText(F)})`, '#ffb060'); game.save();
}

// ---- LOOT ROLLS
{
  const cd = collectDrops;
  collectDrops = (game, w, dt) => { netRollScan(game, w); cd(game, w, dt); };
}
const netRollItemName = d => { try { return d.kind === 'card' ? cardName(d.item) : d.item.name || 'gear'; } catch (e) { return d.kind; } };
// the host's game: a rare drop with friends near is lifted out for a roll
function netRollScan(game, w) {
  const N = game.net; if (!N || N.role !== 'host' || !Object.keys(N.guests).length || !w.drops.length) return;
  for (const d of w.drops) {
    if (d.noRoll || d.taken || (d.kind !== 'card' && d.kind !== 'gear') || !d.item || (d.item.tier | 0) < NPLAY.rollTier) continue;
    const heroes = [['h', w.player], ...netGuestList(game).map(G => [G.gid, netGuestActor(w, G.gid)])].filter(([, a]) => a && Math.hypot(a.x - d.x, a.y - d.y) < NPLAY.rollR);
    if (heroes.length < 2) { d.noRoll = true; continue; }
    heroes.sort((p, q) => Math.hypot(p[1].x - d.x, p[1].y - d.y) - Math.hypot(q[1].x - d.x, q[1].y - d.y));
    d.taken = true; (N.rollQ = N.rollQ || []).push({ kind: d.kind, item: d.item, who: heroes.map(h => h[0]), nearest: heroes[0][0] });
    w.rings.push({ x: d.x, y: d.y, r: 26, t: 0, col: '#ffd23f' }, { x: d.x, y: d.y, r: 14, t: -100, col: '#ffffff' });
  }
  w.drops = w.drops.filter(d => !d.taken);
}
function netRollTick(game, w) {
  const N = game.net, now = performance.now();
  if (!N.roll && N.rollQ && N.rollQ.length) { const q = N.rollQ.shift(); N.roll = Object.assign(q, { id: (N.rollSeq = (N.rollSeq || 0) + 1), at: now, votes: {}, name: netRollItemName(q), rank: RANKS[q.item.tier | 0] }); }
  const R = N.roll; if (!R) return;
  const live = R.who.filter(k => k === 'h' || N.guests[k]);
  if (now - R.at < NPLAY.rollMs && !live.every(k => k in R.votes)) return;
  N.roll = null;
  const need = live.filter(k => R.votes[k]), rolls = need.map(k => [k, 1 + Math.floor(Math.random() * 100)]).sort((p, q) => q[1] - p[1]);
  const win = rolls.length ? rolls[0][0] : live.includes(R.nearest) ? R.nearest : 'h';
  netStatTo(game, win, 'lootWon'); if (win === 'h') game.pickup({ kind: R.kind, item: R.item }); else netShare(game, 'drop', { kind: R.kind, item: R.item }, win);
  const how = rolls.length ? `rolled ${rolls[0][1]}${rolls.length > 1 ? ' (' + rolls.slice(1).map(([k, n]) => `${npName(game, k)} ${n}`).join(', ') + ')' : ''}` : 'everyone passed';
  netDuelNews(game, `Loot roll · Rank ${R.rank} ${R.name}: ${npName(game, win)} wins, ${how}`);
}
// K NEED, ; PASS while a roll you are in is up (main.js for the host, net.js for a guest: before anything else reads the keys)
function netRollKeys(game) {
  const N = game.net; if (!N || game.menu) return;
  const R = N.role === 'host' ? N.roll : N.snap && N.snap.roll, me = npMe(game); if (!R || !R.who.includes(me)) return;
  N.rollVoted = N.rollVoted || {}; if (N.rollVoted[R.id] !== undefined || (N.role === 'host' && me in R.votes)) return;
  const need = hit('KeyK'), pass = !need && hit('Semicolon'); if (!need && !pass) return;
  pressed.delete('KeyK'); pressed.delete('Semicolon'); N.rollVoted[R.id] = need;
  netPlaySend(game, { t: 'rv', id: R.id, need });
}
function drawNetRoll(game) {
  const N = game.net; if (!N) return;
  const R = N.role === 'host' ? N.roll : N.snap && N.snap.roll; if (!R) return;
  const me = npMe(game), left = Math.max(0, Math.ceil(((N.role === 'host' ? NPLAY.rollMs - (performance.now() - R.at) : R.left - (performance.now() - (N.heard || 0)))) / 1000));
  const mine = N.rollVoted && N.rollVoted[R.id], inIt = R.who.includes(me), x = VW / 2 - 120, y = 70;   // (under the area banner and clock)
  ctx.fillStyle = 'rgba(24,16,6,0.9)'; rrect(ctx, x, y, 240, 38, 6); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, 239, 37, 6); ctx.stroke();
  text(`LOOT ROLL · Rank ${R.rank} ${R.kind === 'card' ? 'card' : 'gear'}`, VW / 2, y + 9, '#ffd23f', 7);
  text(R.name.length > 34 ? R.name.slice(0, 33) + '…' : R.name, VW / 2, y + 20, '#ffffff', 7.5);
  text(!inIt ? `Your friends are rolling for it · ${left}s` : mine === undefined ? `K: NEED · ;: PASS   (${left}s)` : `You chose ${mine ? 'NEED' : 'PASS'} · waiting (${left}s)`, VW / 2, y + 31, inIt && mine === undefined ? '#ffe9a8' : '#c9b89a', 7);
}
// what the guests are told (net.js snapshot)
{
  const ns = netSnapshot;
  netSnapshot = (game, w) => {
    const S = ns(game, w), N = game.net, R = N.roll;
    S.fsh = Object.keys(N.fishers || {});
    S.roll = R ? { id: R.id, kind: R.kind, name: R.name, rank: R.rank, who: R.who, left: NPLAY.rollMs - (performance.now() - R.at) } : null;
    return S;
  };
}

;
// ==== js/netsocial.js ====
'use strict';
// PARTY TITLES AND STATS, AND FRIENDS' HOMES in online co-op (net.js).
//   PARTY STATS   each save counts what it did with friends (pr.stats, bumpStat): kills with friends there, party bosses and
//                 quests, runs finished together, loot rolls won, friends revived, campfire feasts shared and how many different
//                 friends it has played with. The ONLINE CO-OP screen shows them as your PARTY RECORD.
//   PARTY TITLES  nine titles (titles.js) are earned from them, worn like any other; a guest earns theirs too. The friends list
//                 shows the title each friend wore when you last played.
//   FRIENDS' HOMES a friend who stands at their home's door in Hearthvale and presses Enter invites the party in. On the host's
//                 Y, the host's game builds that home from the FRIEND's save (layout, tint, furniture, decor) and everyone goes in.
//                 Each player's Enter on the chest or the stove opens their own storage or kitchen; the rest is the owner's.
const NSOCIAL_TITLES = [
  ['partyanimal', 'Party Animal',  0, 'Play with 3 different friends online',   'friendsMet', 3,    ['swift']],
  ['feastmaker',  'Feast Maker',   1, 'Share 15 campfire feasts with friends',  'feasts', 15,       ['regen', 'mana']],
  ['squad',       'Squad Up',      1, 'Beat 5 party bosses',                    'partyBosses', 5,   ['brutal', 'hide']],
  ['contract',    'Contract Crew', 1, 'Finish 10 party quests',                 'partyQuests', 10,  ['crit', 'barrier']],
  ['lifeline',    'Lifeline',      2, 'Revive fallen friends 25 times',         'revives', 25,      ['regen', 'hide', 'barrier']],
  ['raidparty',   'Raid Party',    2, 'Finish 20 runs with friends',            'coopRuns', 20,     ['brutal', 'evade', 'mana']],
  ['luckyhand',   'Lucky Hand',    2, 'Win 10 loot rolls',                      'lootWon', 10,      ['crit', 'vamp', 'evade']],
  ['warband',     'Warband',       3, 'Defeat 2,000 monsters with friends',     'coopKills', 2000,  ['brutal', 'crit', 'frenzy', 'unstop']],
  ['guildleader', 'Guild Leader',  4, 'Beat 50 party bosses',                   'partyBosses', 50,  ['brutal', 'crit', 'hide', 'vamp', 'barrier']],
];
for (const [id, name, tier, how, k, need, pas] of NSOCIAL_TITLES) {
  const t = { id, name, tier, how, prog: pr => [titleStat(pr, k), need], party: true };
  TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas;
}
const NSOCIAL_RECORD = [['Kills with friends', 'coopKills'], ['Party bosses', 'partyBosses'], ['Party quests', 'partyQuests'], ['Runs together', 'coopRuns'], ['Loot rolls won', 'lootWon'], ['Friends revived', 'revives'], ['Feasts shared', 'feasts'], ['Friends met', 'friendsMet']];
// a party stat for one player: the host's own at once, a guest's as a numbered reward ('stat')
function netStatTo(game, pid, k) {
  const N = game.net; if (!N || N.role !== 'host') return;
  if (pid === 'h') { bumpStat(k); return; }
  const G = N.guests[pid]; if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'stat', v: k }); }
}
// a guest's titles: earned on their own save; a new one goes out with their profile so everyone sees it worn
function netGuestTitles(game, dt) {
  const pr = game.profile, n = Object.keys(pr.titles || {}).length, worn = pr.title;
  titlesTick(game, dt);
  if (Object.keys(pr.titles || {}).length !== n || pr.title !== worn) game.net.profDirty = true;
  netFriendTitles(game, dt);
}
// every few seconds: the title each friend here wears now, onto your friends list
function netFriendTitles(game, dt) {
  const N = game.net, pr = game.profile; if ((N.ftT = (N.ftT || 0) - dt) > 0 || !pr || !pr.coopFriends) return; N.ftT = 5000;
  const profs = N.role === 'host' ? Object.values(N.guests).map(G => G.prof) : [N.host, ...Object.entries(N.peers || {}).filter(([k]) => k !== N.gid).map(([, v]) => v)];
  for (const prof of profs) { if (!prof) continue; const f = pr.coopFriends.find(q => q.name === netName(prof)), t = TITLE_BY[prof.title]; if (f) { f.title = t && prof.titles && prof.titles[t.id] ? t.name : ''; f.lv = prof.lv || f.lv; } }
}
// the friends list keeps how many different friends you have met, and the title each one wore
{
  const nr = netRemember;
  netRemember = (game, prof) => {
    const pr = game.profile, name = netName(prof); if (!pr || !prof || name === netName(pr)) return;
    const met = pr.coopMet = pr.coopMet || []; if (!met.includes(name)) { met.push(name); if (met.length > 200) met.shift(); bumpStat('friendsMet'); }
    nr(game, prof);
    const f = (pr.coopFriends || []).find(q => q.name === name), t = TITLE_BY[prof.title]; if (f) f.title = t && prof.titles && prof.titles[t.id] ? t.name : '';
  };
}
// a friend helped someone back up (netparty.js revive): each helper's count
{
  const rt = netReviveTick;
  netReviveTick = (game, w, a, dt) => {
    const p = w.player, near = h => h && !h.dead && Math.hypot(h.x - a.x, h.y - a.y) < NPARTY.reviveR;
    const helpers = [...(p && isDown('Enter') && near(p) ? ['h'] : []), ...Object.values(game.net.guests).filter(G => G.gid !== a.netGid && G.inp && G.inp.rv && near(netGuestActor(w, G.gid))).map(G => G.gid)];
    const up = rt(game, w, a, dt); if (up) for (const pid of helpers) netStatTo(game, pid, 'revives');
    return up;
  };
}
// the PARTY RECORD on the ONLINE CO-OP screen (net.js drawNetMenu)
function drawNetRecord(game) {
  const pr = game.profile; if (!pr) return; const x = 24;
  text('PARTY RECORD', x + 70, 116, '#ffd27a', 8);
  NSOCIAL_RECORD.forEach(([label, k], i) => { const y = 132 + i * 13; text(label, x, y, '#c9c1a8', 7, 'left'); text(String(titleStat(pr, k)).replace(/\B(?=(\d{3})+(?!\d))/g, ','), x + 140, y, '#ffffff', 7, 'right'); });
  const got = NSOCIAL_TITLES.filter(t => pr.titles && pr.titles[t[0]]).length;
  text(`Party titles ${got}/${NSOCIAL_TITLES.length} · Y shows them`, x + 70, 132 + NSOCIAL_RECORD.length * 13 + 6, '#c88aff', 6.5);
}

// ---- FRIENDS' HOMES
const netHomeOwner = (game, ho) => { const N = game.net; return !ho ? N.host : ho === N.gid ? game.profile : (N.peers || {})[ho]; };
// a guest's Enter at their home's door in Hearthvale (net.js netGuestTalk, through netFarmTalk's town check)
function netHomeInvite(game, w) {
  const p = w.player, N = game.net; if (!w.overworld || w.interior || Math.hypot(p.x - (HOME_DOOR.x + TOWN_OX), p.y - (HOME_DOOR.y + TOWN_OY + 10)) > 26) return false;
  netPlaySend(game, { t: 'run', k: 'home' }); game.toast('You invited the party into your home: waiting for the host', '#8fd8ff'); return true;
}
// the host said yes: the friend's home, built from their save, and everyone in
function netEnterFriendHome(game, gid) {
  const N = game.net, G = N.guests[gid]; if (!G) return;
  const mine = game.profile, toast = game.toast; game.profile = G.prof; game.toast = () => {};
  try { enterHome(game, null); } catch (e) { console.warn('friend home', e); } finally { game.profile = mine; game.toast = toast; }
  const w = game.world; if (!w.home) return;
  w.netHomeOf = gid;
  for (const o of w.objects) if (typeof o.draw === 'function' && !o.netHost) { const d = o.draw; o.draw = (...args) => { const me = game.profile; game.profile = G.prof; try { return d(...args); } finally { game.profile = me; } }; o.netHost = true; }
  game.toast(`Welcome to ${netName(G.prof)}'s home`, '#ffe9a8');
}
// the host inside a friend's home: their own chest and stove; the rest belongs to the owner
{
  const hi = homeInteract;
  homeInteract = (game, w) => {
    if (!w.netHomeOf || !w.home) return hi(game, w);
    const p = w.player; let f = null, bd = 24; for (const o of w.homeFeats || []) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < bd) { bd = d; f = o; } }
    if (!f) return false;
    if (f.kind === 'chest') game.openMenu(storageMenu()); else if (f.kind === 'stove') game.openMenu(kitchenMenu());
    else game.toast(`That belongs to ${netName((game.net.guests[w.netHomeOf] || {}).prof)}: your own chest and stove work here`, '#c9c1a8');
    return true;
  };
}

;
// ==== js/netsfx.js ====
'use strict';
// SOUND FOR FRIENDS in online co-op (net.js). The host's game runs every fight, so until now only the host heard it: a guest's
// swings, hits, blocks, parries and kills were silent on their own screen. Now the host notes each combat sound as it plays and
// the next snapshot carries the list; each guest plays them once (sfx.js still rate-limits them, so a crowd doesn't turn to
// noise). Only fight sounds travel: the host's own menus (summons, fusions, pickups) stay on the host's screen.
const NSFX = { keys: ['swing', 'hit', 'block', 'parry', 'kill', 'dash', 'bow', 'cast', 'smite', 'hurt', 'guardBreak', 'burst', 'crushWarn', 'crush', 'steady', 'horn'], max: 16, q: [] };
// the host: note each fight sound while friends are in the room
for (const k of NSFX.keys) {
  const f = SFX[k]; if (!f) continue;
  SFX[k] = (...a) => {
    const N = window.GAME && GAME.net;
    if (N && N.role === 'host' && Object.keys(N.guests || {}).length && NSFX.q.length < NSFX.max) NSFX.q.push(a.length ? [k, a[0]] : [k]);
    return f(...a);
  };
}
// what the guests are told (net.js snapshot): the sounds since the last one
{
  const ns = netSnapshot;
  netSnapshot = (game, w) => { const S = ns(game, w); S.sx = S.away ? [] : NSFX.q.splice(0); NSFX.q.length = 0; return S; };
}
// a guest plays each snapshot's sounds once
{
  const na = netApply;
  netApply = (game, w, S, dt) => {
    const fresh = S && S !== game.net.applied && !S.away;
    const r = na(game, w, S, dt);
    if (fresh && S.sx) for (const [k, v] of S.sx) if (NSFX.keys.includes(k) && SFX[k]) SFX[k](v);
    return r;
  };
}

;
// ==== js/netsidekick.js ====
'use strict';
// SIDEKICK in online co-op (net.js): a friend more than 5 levels below the host would be flattened by the host's monsters, so
// while they are in the host's world their hero fights at the host's level less 3: more HP, MP and attack, by the same steps a
// level-up gives (defs.js LV_GROWTH). It only touches the hero the host's game runs; the friend's own save, level and EXP are
// their own, and EXP still comes in as usual. The party hears it once when they arrive.
const NSIDE = { gap: 5, under: 3 };
function netSidekick(game, a, prof) {
  const host = game.profile.lv || 1, lv = prof.lv || 1, to = host - NSIDE.under, n = to - lv;
  if (!a || host - lv <= NSIDE.gap || n <= 0) return 0;
  const f = a.maxHp ? a.hp / a.maxHp : 1, fm = a.maxMp ? a.mp / a.maxMp : 1;
  a.maxHp += Math.round(n * LV_GROWTH.hp); a.hp = a.maxHp * f;
  if (a.maxMp) { a.maxMp += Math.round(n * LV_GROWTH.mp); a.mp = a.maxMp * fm; }
  a.atk += n * LV_GROWTH.atk; a.sideLv = to;
  return to;
}
{
  const sg = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    const a = sg(game, w, G); if (!a) return a;
    const to = netSidekick(game, a, G.prof);
    if (to && !G.sideTold) { G.sideTold = true; if (typeof netDuelNews === 'function') netDuelNews(game, `${netName(G.prof)} fights at Lv ${to} beside you (sidekick)`); }
    return a;
  };
  const gp = netGuestProfile;
  netGuestProfile = (game, gid, prof) => {
    const r = gp(game, gid, prof), w = game.world, a = w && netGuestActor(w, gid);
    if (a && !a.sideLv) netSidekick(game, a, prof);   // (rebuilt from a new save: boosted again)
    return r;
  };
}

;
// ==== js/main.js ====
'use strict';
// Game controller: scenes, input mapping, HUD, toasts, saving, main loop.

const SOLO = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  atk: ['KeyJ', 'KeyF'], spell: [['KeyQ', 'Digit1'], ['KeyE', 'Digit2'], ['KeyR', 'Digit3']], fusion: [], fsel: [], dash: ['ShiftLeft', 'ShiftRight', 'KeyK'], block: ['KeyL'], layer: ['KeyV', 'Space'], labels: ['Q', 'E', 'R', '', 'Shift', 'V', 'L'] };
const PV1 = { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], atk: ['KeyF'], spell: [['KeyQ'], ['KeyE'], ['KeyR']], fusion: [], fsel: [], dash: ['ShiftLeft'], block: ['KeyH'], layer: ['KeyG', 'KeyT'], labels: ['Q', 'E', 'R', '', 'LShift', 'G', 'H'] };
const PV2 = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['KeyK'], spell: [['KeyI'], ['KeyO'], ['KeyP']], fusion: [], fsel: [], dash: ['ShiftRight', 'Semicolon'], block: ['Period'], layer: ['KeyL', 'Quote'], labels: ['I', 'O', 'P', '', 'RShift', 'L', '.'] };
function readPad(map) {
  return {
    mx: (isDown(...map.right) ? 1 : 0) - (isDown(...map.left) ? 1 : 0),
    my: (isDown(...map.down) ? 1 : 0) - (isDown(...map.up) ? 1 : 0),
    atk: hit(...map.atk), spell: map.spell.map(k => hit(...k)), fusion: false, fsel: false, block: isDown(...(map.block || [])), dash: hit(...map.dash), layer: hit(...map.layer), layerHeld: isDown(...map.layer),
  };
}
// A COPY OF THE SAVE ON DISK (tools/serve.py /save): the browser's storage has come back empty after app restarts, so each save
// is also sent to the local server, at most every 4 s (and once more as the page closes). Only game.save does this: a co-op guest
// replaces game.save (net.js) and the test tools stub it, so neither ever writes the real game's copy.
const DISK = { gap: 4000, last: 0, timer: null, pend: null };
// J4: worldgen.js has read its seed by now: localStorage.getItem is put back as it was (core.js SAVE_SLOT)
if (SAVE_SLOT.gi) { try { Storage.prototype.getItem = SAVE_SLOT.gi; } catch (e) {} SAVE_SLOT.gi = null; }
// D5: every hero read from a save goes through migrateProfile, so a packed save (savepack.js) is expanded there first
{ const mp = migrateProfile; migrateProfile = (pr, ...rest) => mp(typeof saveUnpack === 'function' ? saveUnpack(pr) : pr, ...rest); }
// LIST2 item 9 (2026-11-28): only backups are kept packed. A hero handed over still packed (a backup, an imported file, a cloud,
// archive or GET HERO copy) is expanded first wherever it is written in the full form: the main save (saveGame), the disk and app
// copies, exports, the online backup. A copy is expanded, never the caller's hero; a full hero is passed through untouched.
{ const sj = saveJson; saveJson = (s, pack) => {
  if (pack || !s || typeof s !== 'object' || s._zc == null || typeof saveUnpack !== 'function') return sj(s, pack);
  let f = null; try { f = saveUnpack(JSON.parse(JSON.stringify(s))); } catch (e) { f = null; }
  return sj(f && f._zc == null ? f : s, pack);
}; }
// LIST2 item 9: the text a hero restored from a backup is written back as (the full form; the packed text only when the browser
// would not take the bigger full one, so the hero is never lost)
// LIST2 item 11: when a hero was made, from the times only a new hero gets: the first-steps list's start (firstgoals.js, made
// with the hero), the first day (firstday.js) and the ranking's first day when it was seen, not guessed (rank.js born, bornEst
// false). The earliest of them counts; an older hero with none of them returns null.
const HERO_YOUNG_MS = 7 * 864e5;
function heroMadeAt(pr) {
  if (!pr || typeof pr !== 'object') return null;
  const c = [];
  if (pr.fgoals && pr.fgoals.on && pr.fgoals.at > 0) c.push(+pr.fgoals.at);
  if (pr.firstDay && pr.firstDay.at > 0) c.push(+pr.firstDay.at);
  if (pr.born > 0 && pr.bornEst === false) c.push(+pr.born);
  return c.length ? Math.min(...c) : null;
}
function heroYoung(pr) { const t = heroMadeAt(pr); return t != null && Date.now() - t < HERO_YOUNG_MS; }
function saveRestoreWrite(p, packed) {
  try { localStorage.setItem(SAVE_KEY, saveJson(p)); return true; } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, packed); return true; } catch (e) { return false; }
}
// J4: the PC server keeps one disk copy per device (saves/slot_<port>.json) and takes no slot name, so the disk copy is slot 1's
// alone. In slot 2 or 3 nothing reaches it: diskSave writes nothing, and any other call to the disk copy (/save, its list and
// archive: the closing beacon in diary.js, PREVIOUS HEROES, GET HERO's archive step) answers 'not here' without being sent.
// Hero codes (/save/share), the market and the rest are untouched.
const SLOT_DISK = { on: SAVE_SLOT.now === 1, re: /^(\.\/)?save(\/list|\/archive)?([?#]|$)/ };
if (!SLOT_DISK.on) {
  try {
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? Promise.resolve(new Response('', { status: 404 })) : f0(u, o));
  } catch (e) {}
  try {
    if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? true : b0(u, d)); }
  } catch (e) {}
}
// A6: how many cards Storage at home takes from pickups (a full collection's overflow); generous, far above normal play
// (2026-11-30, a player: over 1,000 kinds of card and Storage sold past 500: now 3,000, two or three of every kind; about 37 bytes a card in the save)
const HOME_STORE_CAP = 3000;
function diskSave(pr) {
  // (J4: slot 1's alone)
  if (!SLOT_DISK.on) return;
  DISK.pend = pr; if (DISK.timer) return;
  DISK.timer = setTimeout(() => { DISK.timer = null; const p = DISK.pend; DISK.pend = null; if (!p) return; DISK.last = Date.now(); fetch('save', { method: 'POST', body: saveJson(p) }).then(r => { if (!r.ok) throw 0; DISK.okAt = Date.now(); DISK.fails = 0; }).catch(() => { DISK.fails = (DISK.fails || 0) + 1; DISK.failAt = Date.now(); }); }, Math.max(0, DISK.gap - (Date.now() - DISK.last)));
}
// (batch 2: not when GET HERO has just put another hero in place, settings.js: the waiting copy is the old hero)
addEventListener('pagehide', () => { if (DISK.pend && typeof heroMovedAway === 'function' && heroMovedAway()) DISK.pend = null; if (DISK.pend && navigator.sendBeacon) { navigator.sendBeacon('save', saveJson(DISK.pend)); DISK.pend = null; } });
// at start-up, when the browser has no save but the disk copy does, it comes back (never for a guest joining a friend's room)
// A save that can't be read (damaged, or written by a test) must never stop the game from opening: it is set aside, untouched,
// under zenonia_card_hunters_v1_bad, and the game goes on as if there were none, so the disk copy (diskRestore) can put the
// last good save back.
// (D3/F5, 2026-11-27: SAVE_BOOT.bad is set when the save could not be read, so the start-up chain can also try the IndexedDB
// backups; SAVE_BOOT.from names where a restored save came from, for the toast)
const SAVE_BOOT = { bad: false, from: null };
// D3 (2026-11-27): THE BACKUP STORE. The three rolling backups (savefile.js) moved out of localStorage, where they shared the ~5 MB
// with the main save, into IndexedDB (database zch_store, object store kv, key 'zch_backups', the same [{ at, lv, name, data }]
// list). Defined here, before savefile.js loads, so the start-up restore below can read it too. Every call resolves (never
// rejects): null / undefined / false when IndexedDB is missing or fails, and savefile.js then keeps using localStorage.
const BKDB = { name: 'zch_store', store: 'kv', open: null };
function bkOpen() {
  if (BKDB.open) return BKDB.open;
  BKDB.open = new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    try {
      if (!window.indexedDB) { fin(null); return; }
      const rq = indexedDB.open(BKDB.name, 1);
      rq.onupgradeneeded = () => { try { if (!rq.result.objectStoreNames.contains(BKDB.store)) rq.result.createObjectStore(BKDB.store); } catch (e) {} };
      rq.onsuccess = () => { const db = rq.result; try { db.onversionchange = () => { try { db.close(); } catch (e) {} BKDB.open = null; }; } catch (e) {} fin(db); };
      rq.onerror = () => fin(null); rq.onblocked = () => fin(null);
      // (a browser that never answers, as some private modes do: treated as no IndexedDB)
      setTimeout(() => fin(null), 4000);
    } catch (e) { fin(null); }
  });
  return BKDB.open;
}
function bkGet(key) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(undefined); return; }
    try { const rq = db.transaction(BKDB.store, 'readonly').objectStore(BKDB.store).get(key); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(undefined); } catch (e) { res(undefined); }
  }));
}
// read, change and write one key in a single transaction (two tabs can't lose each other's backup); resolves with the value
// written once the transaction has finished, or null when it failed
function bkUpdate(key, fn) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(null); return; }
    try {
      const tx = db.transaction(BKDB.store, 'readwrite'), st = tx.objectStore(BKDB.store); let val = null;
      const rq = st.get(key);
      rq.onsuccess = () => { try { val = fn(rq.result); st.put(val, key); } catch (e) { val = null; try { tx.abort(); } catch (e2) {} } };
      tx.oncomplete = () => res(val); tx.onerror = () => res(null); tx.onabort = () => res(null);
    } catch (e) { res(null); }
  }));
}
// F5 (2026-11-27): the Android app's Filesystem plugin, reached straight through the native bridge (appbridge.js loads too late
// for the start-up restore). null outside the app or when the APK lacks the plugin.
function appFs() {
  try {
    const C = window.Capacitor; if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || typeof C.nativePromise !== 'function') return null;
    const H = C.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === 'Filesystem')) return null;
    return (m, o) => C.nativePromise('Filesystem', m, o || {});
  } catch (e) { return null; }
}
// F5: the app's own copy of the save (appbridge.js writes it; Directory DATA, inside the app's private storage)
// (J4: per slot; slot 1 keeps these names, slot 2 is zenonia_save_s2.json and zenonia_save_prev_s2.json)
const APP_SAVE = { file: saveSlotTag('zenonia_save') + '.json', prev: saveSlotTag('zenonia_save_prev') + '.json' };
// J4: this slot's backup list (savefile.js; slot 1 keeps 'zch_backups') and where an unreadable save is set aside
const SLOT_KEYS = { backups: saveSlotTag('zch_backups'), bad: SAVE_KEY + '_bad' };
function safeLoad() {
  try { let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e0) {} const g = loadGame(); if (raw && !g) throw new Error('unreadable'); const p = migrateProfile(g); if (p && !Array.isArray(p.gear)) throw new Error('no gear'); return p; }   // (a garbled save reads as nothing: treat it as damaged so a backup can step in)
  catch (e) {
    console.warn('Save could not be read; set aside', e);
    SAVE_BOOT.bad = true;
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { localStorage.setItem(SLOT_KEYS.bad, raw); localStorage.removeItem(SAVE_KEY); } } catch (e2) {}
    // the newest backup that reads cleanly takes its place (savefile.js keeps them in 'zch_backups')
    try { for (const B of JSON.parse(localStorage.getItem(SLOT_KEYS.backups) || '[]')) { try { const p = migrateProfile(JSON.parse(B.data)); if (p && Array.isArray(p.gear)) { saveRestoreWrite(p, B.data); console.warn('Save restored from a backup'); SAVE_BOOT.from = 'backup'; return p; } } catch (e3) {} } } catch (e4) {}
    return null;
  }
}
function diskRestore() {
  if (game.saved || !SLOT_DISK.on || /[?&]join=/.test(location.search)) return Promise.resolve();
  return fetch('save').then(r => (r.ok ? r.json() : null)).then(p => {
    if (!p || !p.lv || !Array.isArray(p.gear)) return;
    let m; try { m = migrateProfile(p); } catch (e) { return; }   // (a damaged disk copy is left alone too)
    saveGame(p); game.saved = m; game.diskRestored = true;
  }).catch(() => {});
}
// D3: a save that could not be read, with no backup left in localStorage (they moved to IndexedDB): the newest IndexedDB backup
// that reads cleanly takes its place, exactly as safeLoad does with the localStorage ones (before the disk copy is asked)
function idbBackupRestore() {
  if (game.saved || !SAVE_BOOT.bad) return Promise.resolve();
  return bkGet(SLOT_KEYS.backups).then(L => {
    if (game.saved || !Array.isArray(L)) return;
    for (const B of L) {
      let p; try { p = migrateProfile(JSON.parse(B.data)); } catch (e) { p = null; }
      if (!p || !Array.isArray(p.gear)) continue;
      saveRestoreWrite(p, B.data);
      console.warn('Save restored from a backup'); game.saved = p; SAVE_BOOT.from = 'backup'; return;
    }
  }).catch(() => {});
}
// F5: in the Android app, when the browser storage has no save (and neither backup nor disk copy brought one back), the app's own
// copy does, the same way the disk copy does (saveGame, then CONTINUE). Never for a guest joining a friend's room.
function appFileRestore() {
  const fs = appFs();
  if (!fs || game.saved || /[?&]join=/.test(location.search)) return Promise.resolve();
  const read = path => fs('readFile', { path, directory: 'DATA', encoding: 'utf8' }).then(r => {
    let p; try { p = JSON.parse(r && r.data); } catch (e) { return null; }
    if (!p || !p.lv || !Array.isArray(p.gear)) return null;
    try { return { p, m: migrateProfile(JSON.parse(r.data)) }; } catch (e) { return null; }
  }).catch(() => null);
  return read(APP_SAVE.file).then(x => x || read(APP_SAVE.prev)).then(x => {
    if (!x || game.saved || !x.m) return;
    saveGame(x.p); game.saved = x.m; game.diskRestored = true; SAVE_BOOT.from = 'app';
  }).catch(() => {});
}
const NO_INPUT = { mx: 0, my: 0, atk: false, spell: [false, false, false], fusion: false };

const game = {
  profile: null, saved: safeLoad(), reveals: [], scene: 'title', world: null, menu: { type: 'title', cur: 0 }, toasts: [],
  // D1: the browser copy goes through saveQueue (core.js: at most about once a second, at once when the page hides or closes)
  save() { if (this.profile) { if (this.profile.shopBought && this.profile.shopBought.length > 40) this.profile.shopBought = this.profile.shopBought.slice(-24); saveQueue(this.profile); this.saved = this.profile; diskSave(this.profile); } },
  toast(str, col = '#fff') { this.toasts.push({ str, col, t: 0 }); if (this.toasts.length > 5) this.toasts.shift(); if (col !== '#ff8a8a' || /black hole/i.test(str)) logAdd(this, str, col); },   // (the log keeps what happened, not 'you can't do that')
  openMenu(m) { this.menu = m; },
  closeMenu() { this.menu = null; this.refreshPlayer(); },
  openDialog(name, line, role) { this.menu = dialogMenu(name, line, role); },
  refreshPlayer() {
    const w = this.world;
    if (!w || !w.player || !this.profile || this.scene === 'arena') return;
    const old = w.player, fresh = makePlayerActor(this.profile, 0, old.x, old.y);
    // keep the fight state — incl. the Layer skill (transcendence, cooldown, exhaustion) so opening the inventory
    // never cancels or resets it
    keepFightState(old, fresh);   // mid-dash, mid-cast or stunned: carry on exactly where it was
    for (const b of fresh.sup || []) fresh.passives[b.k] = (fresh.passives[b.k] || 0) + b.v;   // (support cards' buffs too)
    if (fresh.kiSurge) kiSurgeStat(fresh, 2);   // (its stats were rebuilt from scratch)
    fresh.hp = Math.max(1, Math.round(fresh.maxHp * old.hp / old.maxHp));
    fresh.mp = Math.min(fresh.maxMp, old.mp);
    w.actors[w.actors.indexOf(old)] = fresh; w.player = fresh;
    // familiars follow the deck: replace them with the current picks
    w.actors = w.actors.filter(a => !(a.ally && a.owner === old && !a.pet));
    w.respawns = w.respawns.filter(r => r.owner !== old || r.pet);
    for (const a of w.actors) if (a.pet && a.owner === old) a.owner = fresh;   // the dog stays (same HP, same place)
    for (const r of w.respawns) if (r.pet && r.owner === old) r.owner = fresh;
    spawnFamiliars(w, fresh);
    if (!w.respawns.some(r => r.pet)) spawnDog(w, fresh);
  },
  // The whole game world is one overworld; `from` only picks where in town you appear.
  goTown(from) {
    this.outside = null;
    grantCoins(this);
    const spawn = from === 'home' ? { x: HOME_DOOR.x, y: HOME_DOOR.y + 18, dir: 2 } : { x: VILLAGE.spawn[0] * T + 8, y: VILLAGE.spawn[1] * T + 8, dir: 2 };
    this.world = makeOverworld(this, spawn); this.scene = 'world';
    if (from === 'start') this.toast('Welcome to Hearthvale! Your home is in the south-east · the road west leads into the Wilds', '#ffe9a8');
  },
  // the PvP hub is the main screen; everything else comes and goes from it
  goHub() {
    // (2026-12-01, the user: going to the hub and back to adventure "should remember players last position": out in the world, or
    // just inside a house or shop (then its door), the spot is kept in pr.lastPos and ADVENTURE puts you back there)
    try {
      const w = this.world, pr = this.profile, ow = w && w.overworld && !w.interior ? w : null;
      const at = ow && ow.player ? { x: ow.player.x, y: ow.player.y } : w && w.door && this.outside && this.outside.overworld ? { x: w.door.x, y: w.door.y + 16 } : null;
      if (pr && !this.net) { if (at) pr.lastPos = { x: Math.round(at.x), y: Math.round(at.y), at: Date.now() }; else delete pr.lastPos; }
    } catch (e) {}
    this.outside = null; this.arena = null; this.world = null;
    grantCoins(this);
    this.scene = 'hub'; this.menu = hubMenu();
    this.save();
  },
  // LIST2 item 11 (2026-11-28): CONTINUE on the title. A hero made less than 7 days ago goes straight into the world, the way
  // ADVENTURE goes from the hub; every other hero (and one whose start is not known) opens the ZENONIA ARENA lobby as before.
  goContinue() {
    // (2026-11-28, the user: "main menu then hub": CONTINUE opens the hub for every hero; LIST2 item 11 sent a hero under a week
    // old straight into the world)
    this.goHub();
  },
  // Adventure always begins in Hearthvale: the road west out of town leads into the Wilds (no jumping ahead to a zone)
  // an adventure starts inside your home in Hearthvale; out the door, the road west leads into the Wilds
  goAdventure() {
    const L = this.profile && this.profile.lastPos;
    if (L && !this.net && isFinite(L.x) && isFinite(L.y)) {   // back where you left off (goHub)
      delete this.profile.lastPos;
      this.goTown('home');
      const w = this.world, p = w && w.player;
      if (p) {
        const at = typeof findOpen === 'function' ? findOpen(w, L.x, L.y) : L; p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.dir = 2;
        for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-18, 18); a.y = p.y + rand(6, 14); a.vx = a.vy = 0; }
        if (typeof regionIndexAt === 'function') { w.region = regionIndexAt(p.x); if (typeof regionName === 'function') w.name = regionName(w.region); }
        if (w.cam) { w.cam.x = p.x - VW / 2 / (w.zoom || ZOOM); w.cam.y = p.y - VH / 2 / (w.zoom || ZOOM); }
        this.toast(w.name ? `Back where you left off · ${w.name}` : 'Back where you left off', '#ffe9a8');
        return;
      }
    }
    this.goTown('home'); enterHome(this, typeof homePointDoor === 'function' ? homePointDoor(this.profile) : null);   // (your home point: towns.js)
    this.toast(typeof homePointOf === 'function' && homePointOf(this.profile) != null ? `Home sweet home in ${homePlace(this.profile)}` : 'Home sweet home — step outside and take the road west into the Wilds', '#ffe9a8');
  },
  backToTitle() {
    // D1: leaving to the title writes the queued save now
    try { saveFlush(); } catch (e) {}
    this.profile = this.saved || newProfile(0);
    this.world = makeOverworld(this, { x: ALTAR.x, y: ALTAR.y + 40 }); this.world.player.alpha = 0;
    this.scene = 'title'; this.profile = null; this.arena = null; this.menu = { type: 'title', cur: this.saved ? 1 : 0 };   // (CONTINUE picked when there is a save)
  },
  goTraining() {   // the training dummy in the coliseum (training.js)
    this.arena = { training: true, cpu: false, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'TRAINING', t: 1100, t0: 1100 } };
    this.world = makeTrainingArena(this); this.scene = 'arena';
  },
  goArena(p2, cpu) {
    this.arena = { p2, cpu, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'Round 1', t: 1300 } };
    this.world = makeArena(this, this.profile, p2, cpu); this.scene = 'arena';
  },
  gainExp(n) {
    const pr = this.profile;
    const meal = this.world && this.world.player && this.world.player.meal;
    if (meal && meal.exp) n = Math.round(n * meal.exp);
    partnerExp(this, n);
    if (pr.lv >= MAX_LV) return;
    pr.exp += n;
    let ups = 0;
    while (pr.lv < MAX_LV && pr.exp >= expNeed(pr.lv)) { pr.exp -= expNeed(pr.lv); pr.lv++; ups++; }
    if (ups) {
      this.refreshPlayer();
      const p = this.world && this.world.player;
      if (p) {
        p.hp = p.maxHp; p.mp = p.maxMp; p.invuln = Math.max(p.invuln || 0, 1500);
        const w = this.world;
        for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 36 + k * 22, t: -k * 120, col: k ? '#fff0b0' : '#ffd23f' });
        // the shockwave: everything close is thrown back and stunned for a moment
        for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.dead) {
          const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d > 90 || d < 1) continue;
          m.vx = dx / d * 240; m.vy = dy / d * 240; m.stun = Math.max(m.stun || 0, 600); if (m.state !== 'air') { m.state = 'hurt'; setAnim(m, 'hurt', true); }
        }
        w.flash = { t: 0, dur: 500, col: '#fff6c8' }; w.shake = Math.max(w.shake || 0, 4);
        if (typeof SFX !== 'undefined') { SFX.smite(); setTimeout(() => SFX.cast(), 160); }
      }
      if (pr.lv >= RESET_LV && typeof tipEvent === 'function') tipEvent(this, 'reset');   // stat reset unlocked
      logAdd(this, `LEVEL UP! You reached Lv ${pr.lv}`, '#ffd23f');
      this.levelFx = { t: 0, lv: pr.lv, ups, gains: { hp: LV_GROWTH.hp * ups, mp: LV_GROWTH.mp * ups, atk: Math.round(LV_GROWTH.atk * ups), pts: POINTS_PER_LV * ups } };
    }
    this.save();
  },
  pickup(d) {
    const pr = this.profile;
    if (typeof SFX !== 'undefined') SFX.pickup();
    if (d.kind === 'card') {
      if (pr.cards.length >= CARD_BAG_MAX && !d.force) {   // a full collection never loses a card: it waits in Storage at home (d.force: one-of-a-kind rewards)
        pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards = pr.storage.cards || [];
        // A6: Storage holds up to HOME_STORE_CAP cards (cards already there are never removed); past that a found card is sold for its gold
        if (pr.storage.cards.length >= HOME_STORE_CAP) { const g = typeof sellCard === 'function' ? sellCard(d.item) : 0; pr.gold = (pr.gold || 0) + g; this.toast(`Storage at home is full (${HOME_STORE_CAP} cards): ${cardName(d.item)} was sold for ${g} G`, '#ffd27a'); return; }
        pr.storage.cards.push(d.item); this.toast(`Collection full: ${cardName(d.item)} sent to Storage at home`, '#ffd27a'); return;
      }
      pr.cards.push(d.item); logAdd(this, `New card: ${cardName(d.item)} (rank ${RANKS[d.item.tier]})`, rankColor(d.item.tier));
      questEvent(this, 'card');
      if (pr.deck.length < deckMax(pr)) pr.deck.push(d.item.uid);
      // an empty Q/E/R slot takes the new card straight away
      pr.spells = pr.spells || [];
      const free = [0, 1, 2].find(i => !pr.spells[i] || !pr.cards.some(c => c.uid === pr.spells[i]));
      if (free !== undefined && !d.item.fusion && equipSpell(this, d.item.uid, free)) { this.refreshPlayer(); this.toast(`${cardName(d.item)} equipped to ${'QER'[free]}`, '#8fffd0'); }
      this.reveals.push({ card: d.item, t: 0 });   // card flips from its back to its face
      if (this.reveals.length > 3) this.reveals.shift();
    } else if (d.kind === 'relic') {
      pr.relics = pr.relics || []; pr.relics.push(d.item);
      this.toast(`RELIC! ${d.item.name} — ${relicLine(d.item)}. Set it on a pedestal at home`, '#ffd23f'); logIcon(this, d.item.icon);
    } else if (d.kind === 'item') {
      addItem(pr, d.item.id, d.item.n || 1); this.toast(`Found ${ITEMS[d.item.id].name}`, '#e8d8a8'); logIcon(this, itemIcon(d.item.id));
    } else if (d.kind === 'goods') {
      pr.goods = pr.goods || {};
      pr.goods[d.item.idx] = (pr.goods[d.item.idx] || 0) + 1;
      this.toast(`Found ${d.item.name}`, '#e8d8a8'); logIcon(this, d.item.icon);
      tipEvent(this, 'goods');
    } else {
      if (pr.gear.length >= 80) { this.toast('Gear storage full (80)', '#ff8a8a'); return; }
      pr.gear.push(d.item);
      this.toast(`Gear! [${RANKS[d.item.tier]}] ${d.item.name}`, rankColor(d.item.tier)); logIcon(this, d.item.icon);      // auto-equip upgrades
      const upgraded = equipBest(pr);
      if (upgraded.includes(d.item)) { this.toast(`Equipped ${d.item.name} (upgrade)`, '#8fffd0'); this.refreshPlayer(); }
    }
    this.save();
  },
};
if (game.saved) game.menu.cur = 1;   // with a save, the title starts on CONTINUE: Enter carries on, it never starts a new hero by accident

// ---------------------------------------------------------------- scene updates
// keys pressed during a freeze frame count on the first frame after it
function flushPressBuf(w) {
  if (!w.pressBuf || w.hitStop > 0) return;
  for (const k of w.pressBuf) pressed.add(k);
  w.pressBuf = null;
}
function updateWorldScene(dt) {
  const w = game.world, p = w.player;
  flushPressBuf(w);
  if (game.net) { netRollKeys(game); netChatKeys(game); netEmoteKeys(game); if (isDown('Enter') && netNearDowned(game, w)) pressed.delete('Enter'); }   // online co-op: the quick-chat wheel, and Enter beside a fallen friend revives instead of talking (netparty.js)
  const safe = w.interior ? !w.dojoRoom : !w.cave && !w.rift && inTown(p.x);   // town and houses are peaceful: talk instead of attacking (the Dojo is for fighting; indoors, map coordinates mean nothing to inTown)
  const calm = safe && !w.rockCave && !w.rcRuins;   // a rock cave is entered like a house (its doors and Enter work as indoors), but it has monsters: you fight there
  if (w.dojoRoom && !w.dojo && hit('Enter') && townInteract(game, w)) return;   // the Dojo Master waits: Enter talks (and starts the match)
  if (hit('Tab', 'KeyI')) { game.openMenu(inventoryMenu(game)); return; }
  if (hit('KeyT') && game.net && netTradeKey(game, w)) return;   // trade with a friend beside you (online co-op: nettrade.js)
  if (hit('Escape') || clicked(MENU_CORNER.x, MENU_CORNER.y, MENU_CORNER.w, MENU_CORNER.h)) { game.openMenu(pauseMenu()); return; }   // pause: resume / main menu / exit
  if (hit('KeyM')) { game.openMenu(journeyMenu()); return; }
  if (storyTrackerH(game) && clicked(VW - 220, 14, 216, 30)) { game.openMenu(journalMenu(game)); return; }   // THE STORY JOURNAL (storybeats.js)
  if (hit('KeyB')) { game.openMenu(diningMenu()); return; }   // MEAL TIME: the eating screen
  if (hit('KeyY')) { game.openMenu(titlesMenu()); return; }   // TITLES
  if (hit('KeyP') || clicked(SEASON.pill.x, SEASON.pill.y, SEASON.pill.w, SEASON.pill.h)) { game.openMenu(seasonMenu()); return; }   // THE SEASON
  if (hit('KeyX') || clicked(GLOG.pill.x, GLOG.pill.y, GLOG.pill.w, GLOG.pill.h)) { game.openMenu(logMenu()); return; }   // THE LOG
  if (hit('KeyZ') || clicked(CRAFT.pill.x, CRAFT.pill.y, CRAFT.pill.w, CRAFT.pill.h)) { game.openMenu(craftMenu()); return; }   // THE WORKSHOP
  if (hit('KeyO') || clicked(SETS.pill.x, SETS.pill.y, SETS.pill.w, SETS.pill.h)) { game.openMenu(setsMenu()); return; }   // CARD SETS
  if ((hit('KeyU') || clicked(TOWER.pill.x, TOWER.pill.y, TOWER.pill.w, TOWER.pill.h)) && !w.cave && !w.rift && w.overworld && !w.interior) { game.openMenu(towerMenu()); return; }   // THE ABYSS TOWER
  if (isDev(game.profile) && (hit('Backquote') || clicked(DEV_BTN.x, DEV_BTN.y, DEV_BTN.w, DEV_BTN.h))) { game.openMenu(devMenu()); return; }   // OmegaKingX's developer panel
  devTick(game, w);
  titlesTick(game, dt);
  if (hit(HERO_P.key) && !(partnerOf(game.profile) || {}).dead) { game.openMenu(partnerMenu()); return; }   // the Hero Partner (heropartner.js)
  if (hit('KeyN')) { if (petsOf(game.profile).length) { game.openMenu(petMenu()); return; } game.toast('No partner yet — adopt a dog with Loyal Hound at the Farm Board', '#c9c1a8'); }
  tipsTick(game, dt);
  hungerTick(game, w, dt);
  autoEatTick(game, w, dt);   // the Auto Feast farm skill
  petTick(game, w, dt);       // the dog's hunger
  dayTick(game, w, dt); restTick(game, dt); partnerBondTick(w, dt);
  if (hit('KeyH') && !w.cave && !w.rift && !leadingBlocks(game)) { game.goHub(); return; }
  if (!calm) beltInput(game);   // the item belt: 5–8, P, or a click
  if (hit('Enter') && !w.interior && vehParkedInteract(game, w)) return;   // get in the parked car (vehicles.js)
  if (safe && !w.interior && hit('Enter') && saleDoorEnter(game, w)) return;   // a house for sale (houses.js)
  if (safe && !p.duelLive && (calm ? hit('Enter', 'KeyJ', 'KeyF', 'Space') : hit('Enter')) && (homeInteract(game, w) || townInteract(game, w))) return;   // (in a duel J swings)
  if (!safe && hit('Enter') && !w.interior && (wellInteract(game, w) || wellLuck(game, w))) return;   // a Windmill Hill well (wellquest.js)
  if (!safe && hit('Enter') && typeof tpInteract === 'function' && tpInteract(game, w)) return;   // a travel point or a goddess (travelpoints.js)
  if (!safe && hit('Enter') && storyNpcInteract(game, w)) return;   // someone a chapter sent you to find (storybeats.js)
  if (!safe && hit('Enter') && wandererInteract(game, w)) return;   // a traveller in the Wilds
  if (hit('Enter') && w.overworld && !w.interior && nodeGather(game, w)) return;   // a herb patch or ore vein (nodes.js)
  if (hit('Enter') && w.overworld && !w.interior && animalLead(game, w)) return;   // a wild animal to lead (animals.js)
  const inp = readPad(coopOn(game) ? coop1Map() : SOLO);   // (in co-op the arrows belong to Player 2: coop.js)
  chiTick(game, w, dt);   // the Ki gauge (chi.js)
  const mine = calm && !p.duelLive ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp;
  if (calm) p.layerReq = false;
  const drive = vehicleInput(game, w, mine);   // the 9 key, parking in town, no fighting at the wheel (vehicles.js)
  const p2in = coopInput(game, w, safe, dt);   // Player 2 (coop.js)
  const netIn = game.net && game.net.role === 'host' ? netGuestInputs(game, w, safe, dt) : null;   // online friends (net.js)
  // (your shadow, the last boss, plays as the arena's computer player: shadowself.js)
  stepWorld(w, dt, a => a === p ? drive : a.netGid ? ((netIn && netIn[a.netGid]) || NO_INPUT) : a.coop2 ? (p2in || NO_INPUT) : a.shadowSelf && !a.dead && !p.dead ? cpuInput(w, a, p, dt) : NO_INPUT);
  if (p.x === p.x && p.y === p.y) p.lastGoodPos = { x: p.x, y: p.y };   // SAFETY NET: a hero whose position turned NaN (a bad push or teleport) would break the camera,
  else { const g = p.lastGoodPos || { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY + 18 }; p.x = g.x; p.y = g.y; p.vx = p.vy = 0; if (!updateWorldScene.nanWarned) { updateWorldScene.nanWarned = true; console.warn('hero position was NaN: put back', g); } }   // and with it culling: the whole world drawn every frame
  vehicleAfter(game, w, dt); vehShieldTick(game, w, dt);   // a crash at full speed, the car's shield (vehicles.js)
  if (w.interior) { dojoTick(game, w, dt); updateInterior(game, w, dt, inp); return; }
  if (w.cave) { updateCave(game, w, dt); return; }
  if (w.rift) { updateRift(game, w, dt); return; }
  updateOverworld(game, w, dt);
  if (game.world === w && evilGateTick(game, w, dt)) return;   // the dark teleporter (evilgate.js)
  if (game.world === w) updateRandomChests(game, w, dt);
  if (game.world === w && updateCaves(game, w, dt)) return;
  if (game.world === w) { bgmTick(w); updateZoneEvents(game, w, dt); updateWanderers(game, w, dt); grandpaTick(game, w, dt); storyTick(game, w); dailyTick(game, w); trialTick(game, w); landmarkTick(game, w); sqTick(game, w); grandpaFade(game, w, dt); rentTick(game, w, dt); landlordFade(w, dt); safeTick(game, w, dt); sideTick(game, w, dt); }   // events, travellers, Grandpa, the rent
  if (game.world === w && w.overworld && !w.interior && zoneDoorTick(game, w, dt, inp)) return;   // the giant trees and the camps (tentfolk.js)
  if (safe && checkDoors(game, w, dt, inp)) return;
  if (p.x > w.bounds.x1 - 16) { p.x = w.bounds.x1 - 24; game.openMenu(arenaMenu()); }
}
function updateArenaScene(dt) {
  const w = game.world, A = game.arena;
  flushPressBuf(w);
  if (A.banner) {
    A.banner.t -= dt;
    if (A.banner.t <= 0) A.banner = A.banner.str.startsWith('Round') ? { str: 'FIGHT!', t: 650, t0: 650 } : null;   // ROUND n ... FIGHT!
  }
  if (A.ranked && !w.rankPrimed) { w.rankPrimed = true; for (const a of w.actors) if (a.cds && a.spells) { for (let i = 0; i < 3; i++) if (a.spells[i]) a.cds[i] = a.spells[i].cd; if (a.kind === 'player') a.layerCd = a.layerCdMax = layerCdOf(a) * RANKED_RULES.layerCd; } }   // ranked: every round opens with the spells and the Layer on cooldown (RANKED_RULES)
  if (A.state === 'match') {
    if (A.ranked) { if (!A.resolved) finishRanked(game, A.wins[0] === 2); stepWorld(w, dt, () => NO_INPUT); return; }
    if (hit('Enter')) game.goArena(A.p2, A.cpu);
    if (hit('Escape')) game.goHub();
    stepWorld(w, dt, () => NO_INPUT);
    return;
  }
  if (hit('Escape')) { if (A.ranked) { A.wins = [0, 2]; A.state = 'match'; } else game.goHub(); return; }   // leaving a ranked match = forfeit
  const frozen = A.banner && A.state === 'fight' && A.banner.str.startsWith('Round');
  stepWorld(w, dt, a => {
    if (frozen || A.state !== 'fight') return NO_INPUT;
    if (a === w.player) return readPad(PV1);
    if (A.training) return NO_INPUT;
    return A.cpu ? cpuInput(w, a, w.player, dt) : readPad(PV2);
  });
  if (A.training) { trainingTick(w, dt); if (w.player.dead || w.player.hp <= 0) { w.player.hp = w.player.maxHp; w.player.dead = false; } return; }   // (no rounds: the dummy never falls)
  if (A.state === 'fight') {
    const loser = [w.player, w.p2].find(a => a.dead);
    if (loser) {
      const winner = loser === w.player ? w.p2 : w.player;
      A.wins[winner.pvp]++;
      winner.state = 'win'; winner.dir = 2; setAnim(winner, 'win', true);
      A.state = 'roundEnd'; A.timer = 2600;
      // K.O.: slow motion, a white flash and a heavy camera kick
      w.slowmo = 900; w.flash = { t: 0, dur: 320, col: '#ffffff' }; w.shake = Math.max(w.shake, 7);
      if (typeof SFX !== 'undefined') SFX.kill();
      A.banner = { str: 'K.O.!', sub: `${arenaName(winner.pvp)} wins the round`, t: 2400, t0: 2400 };
    }
  } else if (A.state === 'roundEnd') {
    A.timer -= dt;
    if (A.timer <= 0) {
      if (A.wins[0] === 2 || A.wins[1] === 2) { A.state = 'match'; }
      else {
        A.round++;
        game.world = makeArena(game, game.profile, A.p2, A.cpu);
        A.state = 'fight'; A.banner = { str: 'Round ' + A.round, t: 1300, t0: 1300 };
      }
    }
  }
}
// who is fighting: your hero's name, the ranked rival's name, or CPU / P2
function arenaName(side) {
  const A = game.arena, pr = game.profile;
  if (side === 0) return (pr && pr.look && pr.look.name) || 'P1';
  return A && A.ranked ? A.ranked.name : A && A.cpu ? 'CPU' : 'P2';
}
function stepWorld(w, dt, inputFor) {
  if (w.hitStop > 0) {   // frozen for impact — but remember every key pressed meanwhile (replayed when it ends)
    w.hitStop -= dt / HIT_STOP;
    if (pressed.size) w.pressBuf = new Set([...(w.pressBuf || []), ...pressed]);
    for (const a of w.actors) if (a.kind === 'player' && !a.dead) { const i = inputFor(a); if (i && i.dash) a.dashBuf = 200; }
    return;
  }
  if (w.slowmo > 0) { w.slowmo -= dt; dt *= 0.4; }
  const P = w.player;
  NPC_FAR.n++;
  let heroes = null;
  for (let ai = 0; ai < w.actors.length; ai++) {
    const a = w.actors[ai];
    // monsters far off-screen sleep until the hero comes near (keeps the big world fast)
    if (a.kind === 'monster' && !a.ally && P && Math.abs(a.x - P.x) > 520 && a.state === 'free') continue;
    // PHONE FRAME WORK (2026-11-28, item 3a): townsfolk more than NPC_FAR (1.5 screens) from every hero (you, a co-op partner, an
    // online friend) take their turn every NPC_FAR.every-th frame with the time gone by since (so they walk and animate as far in
    // the same time); near anyone they are updated every frame again, with any time still owed. Out in the Wilds ~100 of the
    // ~127 actors updated each frame were the towns' folk far behind. (The host sends friends only what is near them: net.js.)
    let d = dt;
    if (a.kind === 'npc' && P) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      let far = true;
      for (const h of heroes) if (Math.abs(a.x - h.x) <= NPC_FAR.x && Math.abs(a.y - h.y) <= NPC_FAR.y) { far = false; break; }
      if (far) { a.farDt = (a.farDt || 0) + dt; if ((NPC_FAR.n + ai) % NPC_FAR.every) continue; d = a.farDt; a.farDt = 0; }
      else if (a.farDt) { d = dt + a.farDt; a.farDt = 0; }
    }
    // OFF-SCREEN MONSTERS (2026-12-06, the user's lag report HCJRVW: ~60 monsters awake round the hero in the Wilds, their
    // thinking a big part of the phone's 18 ms frames). A monster outside the view of every hero (your camera, and the view round
    // any other hero: a co-op partner) takes its turn every other frame with the time gone by since, so it walks and attacks as
    // far in the same time; on screen it is updated every frame again, with any time still owed. Bosses and a monster being
    // swallowed by a black hole always run every frame.
    else if (a.kind === 'monster' && !a.ally && !a.boss && !a.sucked && P && !a.dead) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      if (monOffScreen(w, a, heroes)) { a.offDt = (a.offDt || 0) + dt; if ((NPC_FAR.n + ai) % MON_OFF.every) continue; d = a.offDt; a.offDt = 0; }
      else if (a.offDt) { d = dt + a.offDt; a.offDt = 0; }
    }
    if (a.state !== 'win') updateActor(w, a, d, inputFor(a)); else a.t += d;
  }
  updateEntities(w, dt);
}
const NPC_FAR = { x: WVW * 1.5, y: WVH * 1.5, every: 4, n: 0 };
const MON_OFF = { every: 2, m: 40 };
// hudLayer: draw() runs with ctx pointed at the HUD's own full-size canvas (same drawing scale), at most HUD_LAYER.ms apart, or at
// once when sig changes, the canvas size changes, or there is input this frame (a tap, a click, a held button, a key, typing:
// some HUD parts read the click while they draw). The kept picture is put over the screen every frame. HUD_LAYER.on = false
// draws the HUD straight onto the screen every frame, as before.
const HUD_LAYER = { on: true, ms: 50, c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };
const HUD_LAYER_B = { c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };   // (the rifts' second half: the trackers)
// HUD TILES (LAG REPORT XFVKAU, 2026-12-07, then BUILD IT): the HUD's kept picture was put over the whole screen every frame, and
// cleared whole at each redraw, though most of it is empty (the panels sit round the edges). While the HUD draws into it, every
// drawing call on its canvas marks the screen tiles (HUD_TILE.sz device px) its box covers: rectangles, pictures, text, paths
// (each point as it is added, through the transform of that moment), padded for line widths, shadows and filters. A call whose
// reach can't be known (a Path2D, a filter-free composite that changes pixels outside the shape) marks the whole screen. Only the
// marked tiles, joined into rectangles, are put down each frame and cleared at the next redraw. Too many rectangles, or most of
// the screen, and the picture is put down whole, as before. HUD_TILE.on = false: always whole. HUD_TILE.check(L) (tests): the
// count of drawn pixels outside the marked tiles (0 = nothing lost).
const HUD_TILE = { on: true, sz: 32, full: 0.6, maxRects: 40, fulls: 0, parts: 0,
  ops: new Set(['copy', 'source-in', 'source-out', 'destination-in', 'destination-atop']), fontPx: new Map() };
function hudTrack(L, W, H) {
  const S = HUD_TILE.sz, cols = Math.ceil(W / S), rows = Math.ceil(H / S);
  let k = L.tk;
  if (!k || k.cols !== cols || k.rows !== rows || k.W !== W || k.H !== H) {
    k = L.tk = { cols, rows, W, H, m: new Uint8Array(cols * rows), all: true, mt: null, on: false, hasP: false, p0x: 0, p0y: 0, p1x: 0, p1y: 0, rects: null };
    hudTrackHook(L);
  }
  return k;
}
function hudTrackHook(L) {
  const g = L.g, P = CanvasRenderingContext2D.prototype;
  if (g.__hudTrack) return; g.__hudTrack = true;
  const K = () => L.tk;
  for (const n of ['setTransform', 'resetTransform', 'transform', 'translate', 'scale', 'rotate', 'restore', 'reset']) {
    if (typeof P[n] !== 'function') continue;
    g[n] = function () { const k = K(); if (k) k.mt = null; return P[n].apply(this, arguments); };
  }
  const mt = k => k.mt || (k.mt = g.getTransform());
  const markDev = (k, x0, y0, x1, y1) => {
    if (k.all) return;
    if (!(x0 > -1e7 && y0 > -1e7 && x1 < 1e7 && y1 < 1e7)) { k.all = true; return; }
    if (x1 <= 0 || y1 <= 0 || x0 >= k.W || y0 >= k.H || x1 <= x0 || y1 <= y0) return;
    const S = HUD_TILE.sz, c0 = Math.max(0, Math.floor(x0 / S)), c1 = Math.min(k.cols - 1, Math.floor(x1 / S));
    const r0 = Math.max(0, Math.floor(y0 / S)), r1 = Math.min(k.rows - 1, Math.floor(y1 / S));
    for (let r = r0; r <= r1; r++) { const o = r * k.cols; for (let c = c0; c <= c1; c++) k.m[o + c] = 1; }
  };
  // the extra reach of this call's shadow and filter, in device px (-1: it changes pixels anywhere)
  const reach = () => {
    if (HUD_TILE.ops.has(g.globalCompositeOperation)) return -1;
    let pad = 2;
    if ((g.shadowBlur > 0 || g.shadowOffsetX || g.shadowOffsetY) && g.shadowColor !== 'rgba(0, 0, 0, 0)') pad += g.shadowBlur * 2 + Math.max(Math.abs(g.shadowOffsetX), Math.abs(g.shadowOffsetY)) + 2;
    const f = g.filter;
    if (f && f !== 'none') { let sum = 0; f.replace(/(-?[\d.]+)px/g, (m, v) => { sum += Math.abs(+v); return m; }); pad += sum * 3 * Math.max(1, mt(K()).a) + 8; }
    return pad;
  };
  const scaleOf = m => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  // a box in the drawing's own units, through the transform, padded
  const markUser = (k, x, y, w, h, pad) => {
    if (pad < 0) { k.all = true; return; }
    const m = mt(k), xa = Math.min(x, x + w), xb = Math.max(x, x + w), ya = Math.min(y, y + h), yb = Math.max(y, y + h);
    if (!m.b && !m.c) {
      const X0 = m.a * xa + m.e, X1 = m.a * xb + m.e, Y0 = m.d * ya + m.f, Y1 = m.d * yb + m.f;
      markDev(k, Math.min(X0, X1) - pad, Math.min(Y0, Y1) - pad, Math.max(X0, X1) + pad, Math.max(Y0, Y1) + pad); return;
    }
    let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
    for (let i = 0; i < 4; i++) { const px = i & 1 ? xb : xa, py = i & 2 ? yb : ya, X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
      if (X < ax) ax = X; if (X > bx) bx = X; if (Y < ay) ay = Y; if (Y > by) by = Y; }
    markDev(k, ax - pad, ay - pad, bx + pad, by + pad);
  };
  const live = () => { const k = K(); return k && k.on && !k.all ? k : null; };
  const wrap = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = live(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrap('fillRect', (k, a) => markUser(k, +a[0], +a[1], +a[2], +a[3], reach()));
  wrap('strokeRect', (k, a) => { const r = reach(); markUser(k, +a[0], +a[1], +a[2], +a[3], r < 0 ? r : r + g.lineWidth * scaleOf(mt(k))); });
  wrap('drawImage', (k, a) => {
    const im = a[0], r = reach();
    if (a.length >= 9) markUser(k, +a[5], +a[6], +a[7], +a[8], r);
    else if (a.length >= 5) markUser(k, +a[1], +a[2], +a[3], +a[4], r);
    else markUser(k, +a[1], +a[2], im.width || im.videoWidth || 0, im.height || im.videoHeight || 0, r);
  });
  const textBox = (k, a, stroke) => {
    let r = reach(); if (r < 0) { k.all = true; return; }
    const F = HUD_TILE.fontPx; let px = F.get(g.font); if (px === undefined) { const m = /(\d+(?:\.\d+)?)px/.exec(g.font); px = m ? +m[1] : 40; F.set(g.font, px); }
    let w = P.measureText.call(g, String(a[0])).width; if (a[3] !== undefined && +a[3] < w) w = +a[3];
    if (stroke) r += g.lineWidth * scaleOf(mt(k));
    markUser(k, +a[1] - w - px, +a[2] - px * 1.6, (w + px) * 2, px * 3.2, r);
  };
  wrap('fillText', (k, a) => textBox(k, a, false));
  wrap('strokeText', (k, a) => textBox(k, a, true));
  wrap('putImageData', (k, a) => { const im = a[0]; markDev(k, +a[1] - 1, +a[2] - 1, +a[1] + im.width + 1, +a[2] + im.height + 1); });
  // the path: its box in device px, grown as each point is added
  const pt = (k, x, y, r = 0) => {
    const m = mt(k); let ax, ay, bx, by;
    if (r) { const s = r * scaleOf(m), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; ax = X - s; bx = X + s; ay = Y - s; by = Y + s; }
    else { ax = bx = m.a * x + m.c * y + m.e; ay = by = m.b * x + m.d * y + m.f; }
    if (!k.hasP) { k.hasP = true; k.p0x = ax; k.p0y = ay; k.p1x = bx; k.p1y = by; return; }
    if (ax < k.p0x) k.p0x = ax; if (ay < k.p0y) k.p0y = ay; if (bx > k.p1x) k.p1x = bx; if (by > k.p1y) k.p1y = by;
  };
  const pts = (k, a, n) => { for (let i = 0; i + 1 < n; i += 2) pt(k, +a[i], +a[i + 1]); };
  // (the path is kept whether or not this redraw is being marked, so a fill just after the start sees all of it)
  const wrapP = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = K(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrapP('beginPath', k => { k.hasP = false; });
  wrapP('moveTo', (k, a) => pts(k, a, 2));
  wrapP('lineTo', (k, a) => pts(k, a, 2));
  wrapP('quadraticCurveTo', (k, a) => pts(k, a, 4));
  wrapP('bezierCurveTo', (k, a) => pts(k, a, 6));
  wrapP('arcTo', (k, a) => { pt(k, +a[0], +a[1], Math.abs(+a[4]) || 0); pt(k, +a[2], +a[3], Math.abs(+a[4]) || 0); });
  wrapP('arc', (k, a) => pt(k, +a[0], +a[1], Math.abs(+a[2]) || 0.001));
  wrapP('ellipse', (k, a) => pt(k, +a[0], +a[1], Math.max(Math.abs(+a[2]), Math.abs(+a[3])) || 0.001));
  const box = (k, a) => { const m = mt(k), x = +a[0], y = +a[1], w = +a[2], h = +a[3]; pt(k, x, y); pt(k, x + w, y); pt(k, x, y + h); pt(k, x + w, y + h); void m; };
  wrapP('rect', box);
  wrapP('roundRect', box);
  const usePath = (k, a, extra) => {
    if (a.length && typeof Path2D !== 'undefined' && a[0] instanceof Path2D) { k.all = true; return; }
    const r = reach(); if (r < 0) { k.all = true; return; }
    if (!k.hasP) return;
    const pad = r + extra; markDev(k, k.p0x - pad, k.p0y - pad, k.p1x + pad, k.p1y + pad);
  };
  wrap('fill', (k, a) => usePath(k, a, 0));
  wrap('stroke', (k, a) => usePath(k, a, g.lineWidth * scaleOf(mt(k)) * (g.lineJoin === 'miter' ? Math.max(1, g.miterLimit) : 1) + 2));
}
// (something took a marking call off the canvas, as drawWorld's seam fix does with drawImage: whole this time, and put back)
const HUD_TILE_NAMES = ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'fill', 'stroke', 'beginPath', 'moveTo', 'lineTo', 'arc', 'rect', 'setTransform', 'restore'];
function hudTrackIntact(L) {
  const g = L.g; for (const n of HUD_TILE_NAMES) if (!Object.prototype.hasOwnProperty.call(g, n)) { g.__hudTrack = false; hudTrackHook(L); return false; }
  return true;
}
// the marked tiles as rectangles (device px), or null when the picture should be put down whole
function hudRects(k) {
  if (k.all) return null;
  const S = HUD_TILE.sz, out = [], open = new Map(); let area = 0;
  for (let r = 0; r <= k.rows; r++) {
    const runs = new Set();
    if (r < k.rows) { const o = r * k.cols; for (let c = 0; c < k.cols; c++) if (k.m[o + c]) { let e = c; while (e + 1 < k.cols && k.m[o + e + 1]) e++; runs.add(c * 1000 + e); c = e; } }
    for (const [key, R] of open) if (!runs.has(key)) { out.push(R); open.delete(key); }
    for (const key of runs) {
      const R = open.get(key);
      if (R) R[3] += S;
      else { const c0 = Math.floor(key / 1000), c1 = key % 1000; open.set(key, [c0 * S, r * S, (c1 - c0 + 1) * S, S]); }
    }
  }
  for (const R of out) { R[2] = Math.min(R[2], k.W - R[0]); R[3] = Math.min(R[3], k.H - R[1]); area += R[2] * R[3]; }
  if (out.length > HUD_TILE.maxRects || area > HUD_TILE.full * k.W * k.H) return null;
  return out;
}
HUD_TILE.check = (L = HUD_LAYER) => {
  const k = L.tk; if (!k || !k.rects) return { whole: true };
  const d = L.g.getImageData(0, 0, k.W, k.H).data, inR = new Uint8Array(k.W * k.H);
  for (const [x, y, w, h] of k.rects) for (let j = y; j < y + h; j++) inR.fill(1, j * k.W + x, j * k.W + x + w);
  let out = 0, drawn = 0; for (let i = 0; i < inR.length; i++) if (d[i * 4 + 3]) { drawn++; if (!inR[i]) out++; }
  return { out, drawn, rects: k.rects.length, area: +(k.rects.reduce((s, R) => s + R[2] * R[3], 0) / (k.W * k.H)).toFixed(3) };
};
function hudLayer(now, sig, draw, L = HUD_LAYER) {
  if (!HUD_LAYER.on) return draw();
  const W = cv.width, H = cv.height;
  if (!L.c) { L.c = document.createElement('canvas'); L.g = L.c.getContext('2d'); }
  const sized = L.c.width !== W || L.c.height !== H; if (sized) { L.c.width = W; L.c.height = H; }
  const key = sig + '|' + (game.menu ? game.menu.type : '') + '|' + RES + '|' + W + 'x' + H;
  const input = mouse.click || mouse.down || pressed.size > 0 || typed.length > 0;
  L.frames++;
  if (sized || input || key !== L.sig || now - L.at >= HUD_LAYER.ms || now < L.at) {
    const g = L.g, keep = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    // (HUD TILES: only what the last redraw marked is cleared; whole when it was put down whole, or the size changed)
    const k = HUD_TILE.on ? hudTrack(L, W, H) : (L.tk = null);
    if (k && k.rects && !sized) { for (const R of k.rects) g.clearRect(R[0], R[1], R[2], R[3]); } else g.clearRect(0, 0, W, H);
    if (k) { k.m.fill(0); k.all = !hudTrackIntact(L); k.rects = null; k.hasP = false; }
    const t = keep.getTransform(); g.setTransform(t.a, t.b, t.c, t.d, t.e, t.f); g.imageSmoothingEnabled = keep.imageSmoothingEnabled;
    g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)'; g.font = keep.font; g.textAlign = keep.textAlign; g.textBaseline = keep.textBaseline;
    ctx = g;
    if (k) k.on = true;
    try { draw(); } catch (e) { if (k) k.all = true; throw e; } finally { ctx = keep; if (k) { k.on = false; if (!hudTrackIntact(L)) k.all = true; k.rects = hudRects(k); if (k.rects) HUD_TILE.parts++; else HUD_TILE.fulls++; } }
    L.at = now; L.sig = key; L.redraws++;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.imageSmoothingEnabled = false;
  const rs = HUD_TILE.on && L.tk ? L.tk.rects : null;
  if (rs) { for (const R of rs) ctx.drawImage(L.c, R[0], R[1], R[2], R[3], R[0], R[1], R[2], R[3]); } else ctx.drawImage(L.c, 0, 0);
  ctx.restore();
}
function monOffScreen(w, a, heroes) {
  const cam = w.cam, Z = w.zoom || ZOOM, vw = VW / Z, vh = VH / Z, M = MON_OFF.m;
  if (!cam || a.x > cam.x - M && a.x < cam.x + vw + M && a.y > cam.y - M && a.y < cam.y + vh + M + 40) return false;
  for (const h of heroes) if (h !== w.player && Math.abs(a.x - h.x) < vw / 2 + M && Math.abs(a.y - h.y) < vh / 2 + M + 40) return false;
  return true;
}

// ---------------------------------------------------------------- drawing
// the menus that cover the whole screen with their own picture: the world is not drawn under them (drawScene)
const SCENE_HIDDEN_BY = new Set(['inv']);
function drawScene(now) {
  const w = game.world;
  ctx.fillStyle = '#160f09'; ctx.fillRect(0, 0, VW, VH);
  if (game.scene === 'hub') { arenaBackdrop(now, 0.6); return; }   // the colosseum behind every hub screen
  if (!w) return;
  // (LAG REPORT 5ZJ98E, 2026-12-04: the inventory paints its own scenery over the whole screen (drawBookChrome, invscene.js), so the
  // world and HUD drawn under it were never seen: ~4.5 ms a frame on a PC, and the phone stalled up to 2.9 s with it open)
  if (game.menu && SCENE_HIDDEN_BY.has(game.menu.type)) return;
  let cam;
  if (game.scene === 'arena') cam = cameraFor(w, { x: (w.player.x + w.p2.x) / 2, y: (w.player.y + w.p2.y) / 2 });
  else cam = cameraFor(w, (game.net && netSpectateTarget(game, w)) || (coopOn(game) ? coopCamTarget(w) : w.player));   // (a downed online guest watches a friend: netquest.js)   // (in co-op, between you both)
  if (game.scene === 'title') cam = { x: Math.round(clamp(ALTAR_W.x - WVW / 2 + Math.sin(now / 6000) * 60, w.bounds.x0, w.bounds.x1 - WVW)), y: Math.round(ALTAR_W.y - WVH / 2 - 10) };
  const safe = game.scene === 'world' && (w.interior ? !w.dojoRoom && !w.rockCave : !w.cave && !w.rift && inTown(w.player.x));   // (a rock cave shows the fighting HUD)
  w.showTags = game.scene === 'world' && !safe;
  drawWorld(w, cam, w.bg, now);
  ctx.save(); ctx.scale(w.zoom || ZOOM, w.zoom || ZOOM); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  if (game.net && game.scene === 'world') { drawNetDuelRing(game, now); drawNetRevive(game, w, now); }   // a duel's ring, fallen friends (netduel.js, netparty.js)
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) { drawDoorHints(w, now); if (w.overworld) drawZoneDoors(w, now); }   // (the dark teleporter is drawn with the world, sorted by depth)
  if (w.interior) text('▼ Exit', w.entry.x, w.entry.y + 10, 'rgba(255,233,168,0.8)', 7);
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) {
    text('◀ TO THE WILDS', TOWN_OX + VILLAGE.west[0] * T + 30, TOWN_OY + VILLAGE.west[1] * T - 14, '#ffd23f', 8);
    text('Fusion Fountain', ALTAR_W.x, ALTAR_W.y - 60, '#ffe9a8', 8);
  }
  ctx.restore();

  if (game.scene === 'world') {
    const p = w.player;
    drawDayNight(w, cam, now);
    drawWeather(w, now);
    // THE HUD AS A KEPT PICTURE (2026-12-06, the user's lag report HCJRVW, then BUILD IT): the panels, skill bar, item belt, clock,
    // pills and trackers were a third of the phone's drawing every frame. Out of rifts they are drawn into their own picture
    // (hudLayer below) at most HUD_LAYER.ms apart, and that picture is put down on the other frames; at once on any tap, click or
    // key, a menu opening or closing, or a change of place. A rift draws them as before (its overlay sits between them).
    const hudA = () => {
      drawHUD(p, 0, now, w.name);
      if (coopOn(game)) drawCoopHud(game, w, now);   // Player 2 (coop.js)
      else if (game.net && game.net.role === 'guest') netGuestHud(game, w, now);
      else if (game.net && game.net.role === 'host') netHostHud(game, w, now);   // your friends' panels (net.js)
      if (!w.interior) drawClock(now);
      drawZoneEventHud(game, now);
      if (!safe) drawSpellBar(p, SOLO.labels, VW / 2, VH - 44, now);
      if (!safe && !game.menu) drawItemBelt(game, now);   // potions and the like, right of the skill bar
      drawDogButton(game, now);   // the hound's own button (N)
      if (!game.menu) drawBuffList(p, game.profile, partnerOf(game.profile) && !partnerOf(game.profile).dead ? HERO_P.hud.y + HERO_P.hud.h + 4 : 76, now);   // every buff and debuff with its time left (buffbar.js)
      drawVehicleChip(game, now);   // (vehicles.js)
      drawSeasonPill(game, now); drawTowerPill(game, now); drawSetsPill(game, now); drawCraftPill(game, now); drawPartnerPill(game, now); drawPartnerHud(game, now); drawRelicHud(game, now); drawRestChip(game); drawLogPill(game, now); drawLogFeed(game, now); drawBuffChips(game);
    };
    const hudB = () => {
      if (!game.menu) { const dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; ctx.save(); ctx.translate(0, dy); drawStoryTracker(game, w, now); drawQuestTracker(game, now); ctx.restore(); drawReturnPointer(game, w, now); drawBossBar(game, w, now); }   // (in co-op the trackers sit under Player 2's HUD)
    };
    // (2026-12-07, lag report TDY4F9: rifts still ran at ~26 fps; there the two halves are kept pictures of their own, with the
    // rift's overlay drawn fresh between them, as before)
    if (w.rift) { const rs = `${safe}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}|rift`; hudLayer(now, rs, hudA); (w.rift.evil ? drawEvilOverlay : w.rift.raid ? drawRaidOverlay : w.rift.tower ? drawTowerOverlay : drawRiftOverlay)(w, now); hudLayer(now, rs, hudB, HUD_LAYER_B); }
    else hudLayer(now, `${safe}|${!!w.interior}|${!!w.cave}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}`, () => { hudA(); hudB(); });
    // (online: speech bubbles, the duel's names and countdown, the quick-chat and emote wheels, drawn fresh over the HUD each frame)
    if (game.net) { drawNetChatBubbles(game, w, now, cam); drawNetDuelHud(game, now); drawNetChatWheel(game, now); drawNetEmoteWheel(game); drawNetPq(game, w, now); drawNetSpectate(game, w); drawNetFishers(game, w, cam); drawNetRoll(game); }   // (speech bubbles on the screen layer: crisp, not stretched by the camera's zoom)   // a duel's names and countdown, the quick-chat wheel (netduel.js, netparty.js)   // an online guest: the host's panel, and their own fall (net.js)
    if (!game.menu && !game.levelFx && !game.holeBanner) drawBanner(game, now, Math.max(0, Math.min(50, now - (game.bannerLast || now)))); game.bannerLast = now;   // (an area banner waits for a level-up to finish)
    drawTip(game, now, Math.max(0, Math.min(50, now - (game.tipLast || now)))); game.tipLast = now;
    drawLevelUp(game, w, cam, now);
    drawTitleFx(game, now);   // a new title sweeps in
    drawHoleBanner(game, now);
    if (game.net && game.net.role === 'guest') keyHints(',: chat · Enter: talk · T: trade or duel · Tab: inventory · Esc: leave the room', VH - 11, '#cfe4ff');   // (a guest can't talk or go home from here: net.js)
    else if (safe) keyHints('Tab: inventory · Enter: talk · H: back to the Hub', VH - 11);   // (keycaps on a soft pill: hud.js)
    if (!game.menu) { drawMenuCorner(now); drawDevButton(game, now); }
  }
  if (game.scene === 'arena') {
    const A = game.arena;
    drawHUD(w.player, 0, now, `${arenaName(0)} · ${className(w.player.cls)}`); drawBuffList(w.player, game.profile, 72, now);   // (buffbar.js)
    if (A.training) { drawSpellBar(w.player, PV1.labels, VW / 2, VH - 44, now); drawTrainingPanel(w, now); }   // (training.js)
    else { drawHUD(w.p2, 1, now, `${arenaName(1)} · ${className(w.p2.cls)}`);
    drawSpellBar(w.player, PV1.labels, VW * 0.25, VH - 44, now);
    drawSpellBar(w.p2, PV2.labels, VW * 0.75, VH - 44, now); }
    if (!A.training) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      ctx.fillStyle = A.wins[i] > k ? '#ffd23f' : 'rgba(0,0,0,0.5)';
      ctx.fillRect(i === 0 ? 8 + k * 9 : VW - 15 - k * 9, 62, 7, 4);
    }
    if (A.banner) {
      const B = A.banner, k = 1 - B.t / (B.t0 || B.t || 1), pop = 1 + 0.9 * Math.max(0, 1 - k * 6);
      const ko = B.str === 'K.O.!', fight = B.str === 'FIGHT!';
      goldText(B.str.toUpperCase(), VW / 2, VH / 2 - 46, (ko ? 36 : fight ? 30 : 22) * pop,
        ko ? { glow: 'rgba(255,60,40,0.9)', spacing: 4, cols: ['#ffffff', '#ffd860', '#ff3a1a', '#ffe8a0'] } : { glow: 'rgba(255,200,80,0.8)', spacing: 3 });
      if (B.sub) text(B.sub, VW / 2, VH / 2 - 18, '#ffffff', 9);
    }
    if (A.state === 'match' && !A.ranked) {
      panel(140, 140, 360, 70, '#ffd23f');
      const win = A.wins[0] === 2 ? 0 : 1;
      text(`${arenaName(win).toUpperCase()} WINS THE MATCH!`, VW / 2, 162, win === 0 ? '#ff8a7a' : '#7fc0ff', 18);
      text('Enter: rematch · Esc: back to the Hub', VW / 2, 190, '#e8e2cf', 10);
    }
  }
  if (w.spellName && game.scene !== 'title') {
    const s = w.spellName;
    const sz = s.big ? 11 : 8.5, fit = Math.max(8, Math.min(sz, sz * (VW * 0.7) / Math.max(1, textW(s.str, sz))));   // long layered names shrink to fit
    if (s.cannon != null && s.life) drawCannonShout(s, now); else text(s.str, VW / 2, 84, s.col, fit);
  }
  if (game.scene === 'world') drawCannonWords(w, now);   // the Spirit Cannon's words climbing as it charges (hud.js)
  if (game.net && game.scene === 'world' && !game.menu) drawNetPartyArrows(game, w, now, cam);   // friends off screen: on top of everything (netparty.js)
}

// Picked-up cards fly in face-down, flip to reveal, then slide away (stacked top-right).
// new cards flip in at the right: a little smaller, and at most three at once (cozy, 2026-11-06; they were 76 by 118, all at once)
const REVEAL_LOOK = { w: 62, h: 96, max: 3 };
function drawReveals(dt, now) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'layerscene'].includes(game.menu.type);
  game.reveals.forEach((r, i) => {
    if (i >= REVEAL_LOOK.max) return;   // (the rest wait their turn: a big haul comes in three at a time)
    r.t += dt;
    if (full) return;
    const T = r.t, W = REVEAL_LOOK.w, H = REVEAL_LOOK.h;
    const inK = Math.min(1, T / 300), outK = Math.max(0, (T - 2300) / 300);
    const x = VW - 44 - i * (W + 8) + (1 - inK) * 80 + outK * 80, y = 124;
    const flip = Math.min(1, Math.max(0, (T - 300) / 450));
    ctx.save(); ctx.globalAlpha = Math.min(inK, 1 - outK);
    if (flip >= 0.5) {   // reveal burst
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const b = Math.max(0, 1 - (T - 525) / 500);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 60);
      rg.addColorStop(0, rankColor(r.card.tier, now)); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha *= 0.35 * b + 0.1; ctx.fillStyle = rg;   // (a gentle glow) ctx.fillRect(x - 60, y - 60, 120, 120);
      ctx.restore();
    }
    drawCardFlip(r.card, x, y, W, H, flip, now);
    ctx.restore();
  });
  game.reveals = game.reveals.filter(r => r.t < 2600);
}
// the message pills: cozy and brief (2026-11-06: softer, smaller, shorter, one new one at a time: sessionrecap.js TOAST_PACE)
const TOAST_LOOK = { life: 2600, size: 8.2, fill: 'rgba(46,28,18,0.72)', edge: 'rgba(255,214,150,0.5)' };
function drawToasts(dt) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'gacha', 'layerscene', 'pause'].includes(game.menu.type);   // keep big screens clean (and the pause menu: news lines sat over RESUME; they are in the log)
  game.toasts.forEach((t, i) => {
    if (full) { t.t += dt; return; }
    t.t += dt;
    // each toast sits on a soft dark pill so it reads over any ground; it slides in from a little above, and when an older
    // one goes the rest glide up into place instead of jumping (a new one rises in from just below)
    const news = game.scene === 'hub' && game.menu && game.menu.type === 'hub' && typeof HUB_L !== 'undefined', j = i - Math.max(0, game.toasts.length - 2);   // on the hub: the newest two, in the news strip along the foot (pvp.js HUB_L)
    if (news && j < 0) return;
    // (2026-12-03: out in the world the pills start under the clock's banner and its rows, daynight.js HUD_TOP)
    const top = game.scene === 'world' && typeof hudTopOn === 'function' && hudTopOn() ? HUD_TOP.y + 5 : 70;
    const a = Math.min(1, (TOAST_LOOK.life - t.t) / 400, t.t / 200), ty = news ? HUB_L.news + j * 13 : top + i * 13 + (game.scene === 'arena' ? 30 : 0);
    t.y = t.y == null ? ty + 6 : Math.abs(ty - t.y) > 60 ? ty : t.y + (ty - t.y) * Math.min(1, dt / 90);   // (a jump across the screen, into or out of the hub's strip, just snaps)
    ctx.globalAlpha = Math.max(0, a);
    const S = TOAST_LOOK, tw = textW(t.str, S.size) + 14; ctx.fillStyle = S.fill; rrect(ctx, VW / 2 - tw / 2, t.y - 5, tw, 10, 5); ctx.fill();   // a warm cocoa pill with a soft gold edge
    ctx.strokeStyle = S.edge; ctx.lineWidth = 0.6; rrect(ctx, VW / 2 - tw / 2 + 0.3, t.y - 4.7, tw - 0.6, 9.4, 4.7); ctx.stroke();
    text(t.str, VW / 2, t.y, t.col === 'rainbow' ? '#ffd23f' : t.col, S.size);
    ctx.globalAlpha = 1;
  });
  game.toasts = game.toasts.filter(t => t.t < TOAST_LOOK.life);
}

// a hero rebuilt from their profile (new gear, a level) keeps the fight state: the Layer skill (transcendence, cooldown,
// exhaustion), spell cooldowns, buffs, a dash or a stun, the car. Used by refreshPlayer and for an online Player 2 (net.js)
function keepFightState(old, fresh) {
  for (const k of ['dir', 'state', 'anim', 't', 'loop', 'z', 'vz', 'combo', 'comboT', 'cds', 'fgauge', 'dead', 'driving', 'vDir', 'vStun', 'vSpd', 'vPrev', 'vWant', 'vFroze', 'steps', 'transcend', 'transcendMax', 'cannonCharge', 'layerCd', 'layerCdMax', 'lxpRun', 'exhausted', 'layerEl', 'layerSel', 'arcT', 'fusionUsed', 'layeredT', 'dashCd', 'dashing', 'dash', 'trail', 'castLen', 'invuln', 'chi', 'chiT', 'chiMax', 'chiAt', 'kiCharge', 'chiOn', 'chiLv', 'kiSurge', 'kiSurgeAt', 'stun', 'vx', 'vy', 'juggled', 'blockT', 'blockHeld', 'wellFed', 'heatT', 'sharpT', 'smokeT', 'buffAtk', 'status', 'sup', 'duelId', 'duelLive']) if (old[k] !== undefined) fresh[k] = old[k];
}

// ---------------------------------------------------------------- loop
// B15 (2026-11-27): the menus' update and draw tables, made once instead of as two new objects (and a dozen closures) every
// frame. Each entry looks its function up by name when it runs, as the old per-frame tables did, so a function wrapped
// or replaced by a later script is still the one called; the arguments are the same three.
const MAIN_MENU_UPDATE = {
  title: (g, m2, d) => updateTitle(g, m2, d), class: (g, m2, d) => updateClass(g, m2, d), inv: (g, m2, d) => updateInventory(g, m2, d),
  fusion: (g, m2, d) => updateFusion(g, m2, d), arena: (g, m2, d) => updateArena(g, m2, d), dialog: (g, m2, d) => updateDialog(g, m2, d),
  login: (g, m2, d) => updateLoginBoard(g, m2, d), season: (g, m2, d) => updateSeason(g, m2, d), tower: (g, m2, d) => updateTowerMenu(g, m2, d),
  sets: (g, m2, d) => updateSets(g, m2, d), custom: (g, m2, d) => updateCustom(g, m2, d), charpick: (g, m2, d) => updateCharPick(g, m2, d),
  craft: (g, m2, d) => updateCraft(g, m2, d), glog: (g, m2, d) => updateLog(g, m2, d), credits: (g, m2, d) => updateCredits(g, m2, d),
  curio: (g, m2, d) => updateCurio(g, m2, d), ritual: (g, m2, d) => updateRitual(g, m2, d), sleep: (g, m2, d) => updateSleep(g, m2, d),
  homeward: (g, m2, d) => updateHomeward(g, m2, d), decor: (g, m2, d) => updateDecor(g, m2, d), decorplace: (g, m2, d) => updateDecorPlace(g, m2, d),
  trophies: (g, m2, d) => updateTrophies(g, m2, d), heropartner: (g, m2, d) => updateHeroPartner(g, m2, d),
  pstyle: (g, m2, d) => updatePartnerStyle(g, m2, d), evilpick: (g, m2, d) => updateEvilPick(g, m2, d),
  partnerwarn: (g, m2, d) => updatePartnerWarn(g, m2, d), gacha: (g, m2, d) => updateGacha(g, m2, d), quest: (g, m2, d) => updateQuestMenu(g, m2, d),
  journey: (g, m2, d) => updateJourneyMenu(g, m2, d), trials: (g, m2, d) => updateTrialsMenu(g, m2, d), tlfish: (g, m2, d) => updateFish(g, m2, d),
  tlforge: (g, m2, d) => updateForge(g, m2, d), tlduel: (g, m2, d) => updateDuel(g, m2, d), tlboard: (g, m2, d) => updateBoard(g, m2, d),
  tlcrier: (g, m2, d) => updateCrier(g, m2, d), tlbook: (g, m2, d) => updateFishBook(g, m2, d), hub: (g, m2, d) => updateHub(g, m2, d),
  vs: (g, m2, d) => updateVs(g, m2, d), pvpres: (g, m2, d) => updatePvpRes(g, m2, d), zones: (g, m2, d) => updateZones(g, m2, d),
  pause: (g, m2, d) => updatePause(g, m2, d), shop: (g, m2, d) => updateShop(g, m2, d), storage: (g, m2, d) => updateStorage(g, m2, d),
  pedestal: (g, m2, d) => updatePedestal(g, m2, d), kitchen: (g, m2, d) => updateKitchen(g, m2, d), plant: (g, m2, d) => updatePlant(g, m2, d),
  farm: (g, m2, d) => updateFarmMenu(g, m2, d), pantry: (g, m2, d) => updatePantry(g, m2, d), wardrobe: (g, m2, d) => updateWardrobe(g, m2, d),
  dining: (g, m2, d) => updateDining(g, m2, d), pet: (g, m2, d) => updatePetMenu(g, m2, d), campfire: (g, m2, d) => updateCampfire(g, m2, d),
  titles: (g, m2, d) => updateTitlesMenu(g, m2, d), travel: (g, m2, d) => updateTravel(g, m2, d), goddess: (g, mm, dt) => updateGoddess(g, mm, dt),
  buyhome: (g, m2, d) => updateBuyHome(g, m2, d), homepoint: (g, m2, d) => updateHomePoint(g, m2, d), journal: (g, m2, d) => updateJournal(g, m2, d),
  netmenu: (g, m2, d) => updateNetMenu(g, m2, d), ntrade: (g, m2, d) => updateNetTrade(g, m2, d), ntask: (g, m2, d) => updateNetAsk(g, m2, d),
  nduelask: (g, m2, d) => updateNetDuelAsk(g, m2, d), nrunask: (g, m2, d) => updateNetRunAsk(g, m2, d),
  layerscene: (g, m2, d) => updateLayerScene(g, m2, d), raid: (g, m2, d) => updateRaidMenu(g, m2, d), dev: (g, m2, d) => updateDev(g, m2, d),
  mbook: (g, m2, d) => updateMonsterBook(g, m2, d), dojoboard: (g, m2, d) => updateDojoBoard(g, m2, d),
  dojoroad: (g, m2, d) => updateDojoRoad(g, m2, d), market: (g, m2, d) => updateMarket(g, m2, d), mail: (g, m2, d) => updateMail(g, m2, d),
  echo: (g, m2) => updateEchoHall(g, m2), lvcards: (g, m2) => updateLevelCards(g, m2), asc: (g, m2) => updateAscMenu(g, m2),
  wrshop: (g, m2) => updateWrShop(g, m2), soulaltar: (g, m2) => updateSoulAltar(g, m2), rank: (g, m2) => updateRank(g, m2),
  heart: (g, m2) => updateHeart(g, m2)
};
const MAIN_MENU_DRAW = {
  title: (g, m2, t) => drawTitle(g, m2, t), class: (g, m2, t) => drawClass(g, m2, t), inv: (g, m2, t) => drawInventory(g, m2, t),
  fusion: (g, m2, t) => drawFusion(g, m2, t), arena: (g, m2, t) => drawArenaMenu(g, m2, t), dialog: (g, m2, t) => drawDialog(g, m2, t),
  login: (g, m2, t) => drawLoginBoard(g, m2, t), season: (g, m2, t) => drawSeason(g, m2, t), tower: (g, m2, t) => drawTowerMenu(g, m2, t),
  sets: (g, m2, t) => drawSets(g, m2, t), custom: (g, m2, t) => drawCustom(g, m2, t), charpick: (g, m2, t) => drawCharPick(g, m2, t),
  craft: (g, m2, t) => drawCraft(g, m2, t), glog: (g, m2, t) => drawLog(g, m2, t), credits: (g, m2, t) => drawCredits(g, m2, t),
  curio: (g, m2, t) => drawCurio(g, m2, t), ritual: (g, m2, t) => drawRitual(g, m2, t), sleep: (g, m2, t) => drawSleep(g, m2, t),
  homeward: (g, m2, t) => drawHomeward(g, m2, t), decor: (g, m2, t) => drawDecor(g, m2, t), decorplace: (g, m2, t) => drawDecorPlace(g, m2, t),
  trophies: (g, m2, t) => drawTrophies(g, m2, t), heropartner: (g, m2, t) => drawHeroPartner(g, m2, t),
  pstyle: (g, m2, t) => drawPartnerStyle(g, m2, t), evilpick: (g, m2, t) => drawEvilPick(g, m2, t),
  partnerwarn: (g, m2, t) => drawPartnerWarn(g, m2, t), gacha: (g, m2, t) => drawGacha(g, m2, t), quest: (g, m2, t) => drawQuestMenu(g, m2, t),
  journey: (g, m2, t) => drawJourneyMenu(g, m2, t), trials: (g, m2, t) => drawTrialsMenu(g, m2, t), tlfish: (g, m2, t) => drawFish(g, m2, t),
  tlforge: (g, m2, t) => drawForge(g, m2, t), tlduel: (g, m2, t) => drawDuel(g, m2, t), tlboard: (g, m2, t) => drawBoard(g, m2, t),
  tlcrier: (g, m2, t) => drawCrier(g, m2, t), tlbook: (g, m2, t) => drawFishBook(g, m2, t), hub: (g, m2, t) => drawHub(g, m2, t),
  vs: (g, m2, t) => drawVs(g, m2, t), pvpres: (g, m2, t) => drawPvpRes(g, m2, t), zones: (g, m2, t) => drawZones(g, m2, t),
  pause: (g, m2, t) => drawPause(g, m2, t), shop: (g, m2, t) => drawShop(g, m2, t), storage: (g, m2, t) => drawStorage(g, m2, t),
  pedestal: (g, m2, t) => drawPedestal(g, m2, t), kitchen: (g, m2, t) => drawKitchen(g, m2, t), plant: (g, m2, t) => drawPlant(g, m2, t),
  farm: (g, m2, t) => drawFarmMenu(g, m2, t), pantry: (g, m2, t) => drawPantry(g, m2, t), wardrobe: (g, m2, t) => drawWardrobe(g, m2, t),
  dining: (g, m2, t) => drawDining(g, m2, t), pet: (g, m2, t) => drawPetMenu(g, m2, t), campfire: (g, m2, t) => drawCampfireMenu(g, m2, t),
  titles: (g, m2, t) => drawTitlesMenu(g, m2, t), travel: (g, m2, t) => drawTravel(g, m2, t), goddess: (g, mm, now) => drawGoddess(g, mm, now),
  buyhome: (g, m2, t) => drawBuyHome(g, m2, t), homepoint: (g, m2, t) => drawHomePoint(g, m2, t), journal: (g, m2, t) => drawJournal(g, m2, t),
  netmenu: (g, m2, t) => drawNetMenu(g, m2, t), ntrade: (g, m2, t) => drawNetTrade(g, m2, t), ntask: (g, m2, t) => drawNetAsk(g, m2, t),
  nduelask: (g, m2, t) => drawNetDuelAsk(g, m2, t), nrunask: (g, m2, t) => drawNetRunAsk(g, m2, t),
  layerscene: (g, m2, t) => drawLayerScene(g, m2, t), raid: (g, m2, t) => drawRaidMenu(g, m2, t), dev: (g, m2, t) => drawDev(g, m2, t),
  mbook: (g, m2, t) => drawMonsterBook(g, m2, t), dojoboard: (g, m2, t) => drawDojoBoard(g, m2, t), dojoroad: (g, m2, t) => drawDojoRoad(g, m2, t),
  market: (g, m2, t) => drawMarket(g, m2, t), mail: (g, m2, t) => drawMail(g, m2, t), echo: (g, m2, t) => drawEchoHall(g, m2, t),
  lvcards: (g, m2, t) => drawLevelCards(g, m2, t), asc: (g, m2, n) => drawAscMenu(g, m2, n), wrshop: (g, m2, n) => drawWrShop(g, m2, n),
  soulaltar: (g, m2, n) => drawSoulAltar(g, m2, n), rank: (g, m2, n) => drawRank(g, m2, n), heart: (g, m2, n) => drawHeart(g, m2, n)
};
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);   // asked for first, so an error in one frame can't stop the game for good
  // (FRAME RATE caps at the chosen rate, 2026-11-27: 60 ran at 90-120 on fast phone screens, hot and hungry for battery)
  if (now - last < (typeof SET !== 'undefined' && SET.fps === 30 ? 29 : 15)) return;   // FRAME RATE 30 (settings.js; phones start there): every other screen frame is skipped, so a phone runs cooler
  const dt = Math.max(0, Math.min(50, now - last)); last = now;
  if (!game.menu && game.scene === 'hub') game.menu = hubMenu();   // closing Deck / Summon / Versus returns to the hub
  const m = game.menu;
  if (m) {
    MAIN_MENU_UPDATE[m.type](game, m, dt);
    if (game.world && game.scene === 'title') { updateEntities(game.world, dt); for (const a of game.world.actors) if (a.kind === 'npc') updateActor(game.world, a, dt, NO_INPUT); }
  } else if (game.scene === 'world') { if (game.net && game.net.role === 'guest') netGuestFrame(game, dt); else updateWorldScene(dt); }   // (an online guest only draws the host's world: net.js)
  if (game.scene === 'world' && game.world && game.net && game.net.role === 'host') netHostTick(game, game.world, dt);   // (online co-op host: keeps talking to the guest even while a menu is open, net.js)
  else if (game.scene === 'arena') updateArenaScene(dt);
  frameReset();   // (core.js: no leftover filter or blend from the last frame)
  drawScene(now);
  const mm = game.menu;
  if (mm) MAIN_MENU_DRAW[mm.type](game, mm, now);
  playTick(game, dt);   // the playtime clock (journey.js)
  drawReveals(dt, now);
  drawToasts(dt);
  endFrameInput();
}

// SMOOTHER START-UP (2026-11-29): the first world took ~8 s in one go, the loading screen frozen and the page deaf to taps. Most of
// it was work that depends only on the world seed and is kept once made: the tidy grid of water, bridges and paths (tidyworld.js
// tidyGridSteps, ~4 s) and the landmark and site checks of every area (landmarks.js lmStaticSteps, ~2 s). Here they are made
// first, a slice of ZCH_WARM.slice ms at a time with a breath for the loading screen after each (boot.js zchBreathe), and the
// message under the logo counts them up ("Building the world… 42%"). makeOverworld then finds them made: the same world as before.
// (PHONE START-UP, 2026-12-08: slices of 12 ms, each followed by a ~16 ms breath, left the user's phone waiting more than working;
// 32 ms slices keep the loading screen moving at about 20 frames a second and cut the breaths by more than half)
const ZCH_WARM = { slice: 32 };
async function zchWarmWorld() {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0))), status = document.getElementById('load');
  const jobs = [], seen = new Set();
  if (typeof tidyGridJob === 'function') jobs.push({ n: WILDS.h * Math.ceil(WILDS.w / ((typeof TIDY === 'object' && TIDY.stepTiles) || WILDS.w)), it: () => tidyGridJob() });
  if (typeof lmStaticSteps === 'function') {
    const want = R => { if (!R || seen.has(R)) return; seen.add(R); jobs.push({ n: R.h * Math.ceil(R.w / (typeof LM_STEP_TILES === 'number' ? LM_STEP_TILES : R.w)), it: () => lmStaticSteps(R) }); };
    // (the areas the landmarks look in, then every area that gets sites: the same ones planLandmarks and planSites ask about)
    try { for (let z = 0; z < LANDMARKS.length; z++) zoneAreas(z).slice(1, -1).filter(R => !isGoddessTown(R)).forEach(want); } catch (e) {}
    try { for (const R of REGIONS) if (R.zone != null && R.zone >= 0 && !R.town && !isGoddessTown(R) && SITES.pieces[R.zone]) want(R); } catch (e) {}
  }
  const total = jobs.reduce((a, J) => a + J.n, 0) || 1; let done = 0, t = performance.now(), shownPct = -1;
  const show = () => { const pct = Math.min(99, Math.floor(100 * done / total)); if (status && pct !== shownPct) { shownPct = pct; status.textContent = `Building the world… ${pct}%`; } };
  for (const J of jobs) {
    let it = null; try { it = J.it(); } catch (e) { it = null; }
    let k = 0;
    if (it) for (;;) {
      let r; try { r = it.next(); } catch (e) { console.warn('start-up warm-up:', e); break; }
      if (r.done) break;
      k++; done++;
      if (performance.now() - t > ZCH_WARM.slice) { show(); await breathe(); t = performance.now(); }
    }
    done += Math.max(0, J.n - k);
  }
  if (status) status.textContent = 'Building the world…';
  try { performance.mark('zch-warm'); } catch (e) {}
}
// then, once the title's world is built, the ground it shows (Hearthvale round the fountain, the hub's picture too): its chunks
// painted in slices (world.js bgJobRun, the idle painter's own steps) before the title appears, instead of all at once in the
// title's first frame. (After the world, not before: part of that ground is painted from what makeOverworld sets up.)
async function zchWarmGround(w) {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0)));
  try {
    const bg = w && w.bg; if (!bg || !bg.chunks || typeof bgJobRun !== 'function' || !waterRef()) return;
    const x0 = w.player.x - WVW, x1 = w.player.x + WVW;
    for (const ch of bg.chunks) {
      if (ch.c || ch.x >= x1 || ch.x + ch.w <= x0) continue;
      for (let n = 0; n < 3000 && !ch.c; n++) {
        if (!bgJobRun(bg, ch, ZCH_WARM.slice) && !ch.job) break;
        if (!ch.c) await breathe();
      }
      await breathe();
    }
  } catch (e) { console.warn('start-up ground:', e); }
}
preloadAll().then(idbBackupRestore).then(diskRestore).then(appFileRestore).then(zchWarmWorld).then(() => new Promise(r => setTimeout(r, 30))).then(() => {   // (a moment for the 'Building' line to show)
  // title backdrop: the town with villagers wandering
  game.profile = game.saved || newProfile(0);
  game.world = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
  game.world.player.alpha = 0;
  game.scene = 'title';
  game.profile = null;
  return zchWarmGround(game.world);
}).then(() => {
  let auto = false; try { auto = sessionStorage.getItem('zch_autostart') === '1'; sessionStorage.removeItem('zch_autostart'); } catch (e) {}
  // just made a new hero: their new world is ready. ONBOARDING 2/6: straight out of the front door, no lobby (firstday.js)
  if (auto && game.saved) { game.profile = game.saved; game.closeMenu(); if (typeof fdStartHere === 'function' && fdIsFresh(game.profile)) fdStartHere(game, {}); else game.goHub(); }
  { let sec = false; try { sec = sessionStorage.getItem('zch_secret') === '1'; sessionStorage.removeItem('zch_secret'); } catch (e) {}
    if (sec && game.profile) game.toast('A hidden hero answers: OmegaKingX!', '#ffd23f'); }   // (the secret Assassin name, ui.js customDone)
  // J4: just switched hero slots (saveslots.js): an empty slot opens straight on choosing a new hero, a filled one says whose it is
  { let sw = null; try { sw = sessionStorage.getItem('zch_slotgo'); sessionStorage.removeItem('zch_slotgo'); } catch (e) {}
    if (sw && !auto) {
      if (!game.saved) { if (sw === 'new') game.menu = { type: 'class', cur: 0 }; game.toast(`Hero slot ${SAVE_SLOT.now} · a new hero begins here`, '#ffe9a8'); }
      else { if (game.menu && game.menu.type === 'title') game.menu.cur = 1; game.toast(`Hero slot ${SAVE_SLOT.now} · ${(game.saved.look && game.saved.look.name) || 'Hero'}, Lv ${game.saved.lv || 1}`, '#ffe9a8'); }
    } }
  if (game.diskRestored || SAVE_BOOT.from === 'backup') { game.toast(`Save restored from ${SAVE_BOOT.from === 'app' ? "the app's own copy" : SAVE_BOOT.from === 'backup' ? 'a backup' : 'disk'}: ${(game.saved.look && game.saved.look.name) || 'your hero'}, Lv ${game.saved.lv}`, '#8fffb0'); if (game.menu && game.menu.type === 'title') game.menu.cur = 1; }   // (CONTINUE picked)
  { const s = document.getElementById('load'); if (s) s.remove(); }
  requestAnimationFrame(frame);
  try { performance.mark('zch-title'); } catch (e) {}
  // SMOOTHER START-UP (2026-11-29): the hub's ADVENTURE picture of Hearthvale (pvp.js hubSnapshot) is made from this title world in
  // idle time once the title has settled, so the hub's first frame no longer builds a whole second world (~1.2 s). Leaving the
  // title for the hub before then makes it on the way, from the same world (one drawing, not a build).
  { const snapNow = () => { try { const W = game.world; if (typeof hubSnapshot === 'function' && !HUB_SNAP && !HUB_SNAP_TRIED && game.scene === 'title' && W && W.overworld && W.player) hubSnapshot(game, performance.now(), W); } catch (e) {} };
    setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(snapNow, { timeout: 3000 }); else snapNow(); }, 1500);
    const gh = game.goHub; game.goHub = function (...a) { snapNow(); const r = gh.apply(this, a); if (typeof loginWarmSoon === 'function') loginWarmSoon(this); return r; }; }
});

window.GAME = game;


// E18 (2026-11-27): SHARP PIXELS. core.js fitCanvas stretches the canvas to fill the window by any fraction, which blurs the
// pixel art. Where the window allows, the canvas is shown at a whole-number multiple of its own pixels instead (one canvas pixel
// = 1, 2, 3... screen pixels, measured in device pixels so a phone's or a zoomed screen's pixel ratio counts), letterboxed in
// the dark page, when that loses less than PIXFIT.lose of the size; otherwise the full fit stays. It runs after core.js's own
// listeners (registered later), also on visualViewport resize and orientationchange, and then lets touch.js re-place its buttons.
// NATIVE RESOLUTION (2026-11-28): the canvas is now made at the screen's own pixel size at load (core.js RES_FIT), so the whole
// multiple is normally 1 (1:1, nothing resampled). The fitting itself moved to core.js resFit (placed on whole screen pixels;
// smoothly scaled, not square-pixel stretched, when no whole multiple fits within PIXFIT.lose); pixFit keeps its name and hooks.
const PIXFIT = { lose: 0.15, on: true };
function pixFit() { resFit(); }
fitCanvas = pixFit;
{
  let again = 0;
  const refit = () => { pixFit(); if (typeof TOUCH !== 'undefined' && TOUCH.refit) TOUCH.refit(); };
  // (a phone reports its new size a moment after it turns: fit again shortly after)
  const later = () => { refit(); clearTimeout(again); again = setTimeout(refit, 250); };
  addEventListener('resize', later); addEventListener('orientationchange', later);
  if (window.visualViewport) visualViewport.addEventListener('resize', later);
  try { new ResizeObserver(() => pixFit()).observe(document.documentElement); } catch (e) {}
  pixFit();
}
;
// ==== js/extrafx.js ====
'use strict';
// THE EXTRA EFFECTS IN PLAY (2026-11-26, the user chose them: "hits and crits" and "statuses and drops"). Small, calm effects
// from the free CC0 packs (tools/build_extra_fx.py -> assets/extra_fx.png, xf_*):
//   HITS      your melee hits leave a small hit spark, a crit a bigger one (combat.js dealDamage calls xfHit)
//   STATUSES  a foe set burning, poisoned, frozen, shocked or cracked gets a little burst of that element, once as it starts
//   DROPS     a rare drop (a card or gear of rank SS or more, or a relic) twinkles as it lands and now and then while it waits
const XF = { hitK: 0.6, critK: 0.9, rareTier: 7, twinkleMs: 2600,
  status: { fire: ['xf_hit_fire', 0.9], poison: ['xf_boom_toxic', 0.5], ice: ['xf_magic_ice', 0.6], lightning: ['xf_gv_spark', 0.5], earth: ['xf_hit_big', 0.6] } };
const xfPush = (w, key, x, y, k) => { const f = typeof vfxAt === 'function' && vfxAt(key, x, y, k); if (f && w && w.fx) w.fx.push(f); };
function xfHit(world, att, x, y, crit) {
  if (!att || att.kind !== 'player') return;
  xfPush(world, crit ? 'xf_hit_big' : 'xf_hit', x, y + 6, crit ? XF.critK : XF.hitK);
}
// statuses: the element's burst, only when the status starts (not every time it is topped up)
{ const base = applyStatus; applyStatus = (def, el, b) => {
  const s = def && def.status, was = s && (el === 'fire' ? !!s.burn : el === 'poison' ? !!s.poison : el === 'ice' ? s.freeze > 0 : el === 'lightning' ? s.shock > 0 : el === 'earth' ? s.crack > 0 : true);
  const r = base(def, el, b);
  const X = XF.status[el], w = window.GAME && GAME.world;
  if (!was && X && w && def && !def.dead) xfPush(w, X[0], def.x, def.y - 14 - (def.z || 0), X[1]);
  return r;
}; }
// rare drops: a twinkle as one lands, then every couple of seconds while it lies there
const xfRare = d => d && ((d.kind === 'card' || d.kind === 'gear') && d.item && (d.item.tier || 0) >= XF.rareTier || d.kind === 'relic' || (d.item && d.item.hl));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor);
  if (w && w.drops) for (const d of w.drops) {
    if (!xfRare(d)) continue;
    if (d.xfT == null) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_stars', d.x, d.y - 10, 0.6); }
    else if ((d.xfT -= dt) <= 0) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_twinkle', d.x + rand(-6, 6), d.y - 12 + rand(-4, 4), 1); }
  }
  return r;
}; }

;
// ==== js/lvslot.js ====
'use strict';
// THE LEVEL SLOT (2026-11-26, the user: "an extra slot just for level cards, only 1 equipped, and in the deck only 1"; chose
// key 5, now 0, and "level slot only"). A level card (hollowsoul.js, c.hl) never goes in Q/E/R: it has its own slot, cast with 4 (or
// a tap on its button left of the spell bar). At most ONE level card is in the deck, and that one IS the equipped one: putting
// another in (Add to Deck, a spell key, the dev button) swaps it for the one there (lvNormalize keeps the newcomer).
// pr.lvSlot = its uid. Its cooldown is kept by time (LV.readyAt), so a fresh hero actor (refreshPlayer) keeps it.
// (2026-11-27, the user: the slot and the item belt were "overlapping": both used 5, and the Thank You card's slime looked like a
// potion. Now its own key, 0, and the slot shows a small level-card block: the card's colours, an ∞ and its level.)
// (later the same day: 0 was also the sound's mute key, sfx.js, so the level card moved to 4; fusion select keeps C)
const LV = { key: 'Digit4', key2: 'Numpad4', label: '4', readyAt: 0, col: '#c9a8ff', gap: 8 };
const lvCard = pr => pr && pr.lvSlot && (pr.cards || []).find(c => c.uid === pr.lvSlot && c.hl) || null;
const lvIsLevel = (pr, u) => { const c = (pr.cards || []).find(x => x.uid === u); return !!(c && c.hl); };
// one level card in the deck (the newest wins), none in Q/E/R, and the slot is the one in the deck
function lvNormalize(pr) {
  if (!pr || !pr.deck) return;
  const inDeck = pr.deck.filter(u => lvIsLevel(pr, u));
  if (inDeck.length > 1) { const keep = inDeck.find(u => u !== pr.lvSlot) || inDeck[inDeck.length - 1]; pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u) || u === keep); }
  if (pr.spells) {
    const inSpells = pr.spells.filter(u => u && lvIsLevel(pr, u));
    if (inSpells.length) {   // a level card in Q/E/R (an older save, or a key pressed in the deck screen): it moves to its own slot
      pr.spells = pr.spells.map(u => u && lvIsLevel(pr, u) ? null : u);
      const u = inSpells[0];
      if (!pr.deck.includes(u)) { pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x)); pr.deck.push(u); }
      else pr.deck = pr.deck.filter(x => !lvIsLevel(pr, x) || x === u);
    }
  }
  pr.lvSlot = pr.deck.find(u => lvIsLevel(pr, u)) || null;
}
// equip a level card: it takes the deck's level place (or an ordinary card's last place if the deck is full)
function lvEquip(game, uid) {
  const pr = game.profile; if (!lvIsLevel(pr, uid)) return false;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u));
  if (pr.deck.length >= deckMax(pr)) { const out = [...pr.deck].reverse().find(u => !pr.spells.includes(u)); if (!out) { game.toast('Deck is full — remove a card from the deck first', '#ff8a8a'); return false; } pr.deck = pr.deck.filter(u => u !== out); }
  pr.deck.push(uid); pr.lvSlot = uid; pr.spells = pr.spells.map(u => u === uid ? null : u);
  const c = pr.cards.find(x => x.uid === uid); game.toast(`${cardName(c)} → level slot (${LV.label})`, LV.col);
  if (game.refreshPlayer) game.refreshPlayer(); game.save(); return true;
}
// a level card sent to Q/E/R goes to the level slot instead
{ const base = equipSpell; equipSpell = (game, uid, slot) => lvIsLevel(game.profile, uid) ? lvEquip(game, uid) : base(game, uid, slot); }
// every save and every hero rebuild keeps the rules
{ const G = () => window.GAME; let wrapped = false;
  const wrap = () => { const g = G(); if (!g || wrapped) return; wrapped = true;
    const sv = g.save.bind(g); g.save = (...a) => { lvNormalize(g.profile); return sv(...a); };
    const rp = g.refreshPlayer.bind(g); g.refreshPlayer = (...a) => { lvNormalize(g.profile); return rp(...a); }; };
  (function wait() { if (G() && G().save && G().refreshPlayer) wrap(); else setTimeout(wait, 200); })(); }
// the card screen: a level card shows LEVEL SLOT (4) where the Q / E / R buttons would be
{ const base = cardPopupButtons; cardPopupButtons = (pr, c, m) => {
  const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
  const qer = B.filter(b => /^spell\d$/.test(b.act || '')); if (!qer.length) return B;
  const dh = B.find(b => b.head === 'DECK'), x = qer[0].x, y = qer[0].y, w = qer[qer.length - 1].x + qer[qer.length - 1].w - x, on = pr.lvSlot === c.uid;
  const head = B.find(b => b.head === 'SPELL SLOT'); if (head) head.head = 'LEVEL SLOT';   // (a level card goes in the deck by going in this slot, so its own DECK buttons go)
  return B.filter(b => !qer.includes(b) && b.act !== 'pickslot' && b.act !== 'deck' && b.head !== 'DECK' && b.act !== 'undeck').concat([{ label: on ? `Take out of the level slot` : `Equip to level slot (${LV.label})`, act: on ? 'lvoff' : 'lvslot', on, col: on ? '#ffb88a' : LV.col, x, y, w, h: 22, primary: !on }]);
}; }
{ const base = updateCardPopup; updateCardPopup = (game, m) => {
  const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl && !m.details) {
    const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lvslot' || x.act === 'lvoff'), pr = game.profile;
    if (b && (clicked(b.x, b.y, b.w, b.h) || hit(LV.key, 'Enter'))) {
      if (b.act === 'lvslot') lvEquip(game, c.uid);
      else { pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save(); }
      return;
    }
  }
  return base(game, m);
}; }
// CASTING with 5 (or a tap on the slot)
let lvTap = false;
function lvCast(game, w, a) {
  const pr = game.profile, c = lvCard(pr); if (!c) { floatText(w, a.x, a.y - 44, 'No level card in the level slot', '#aaa', 8); return; }
  const sp = cardSpell(c), now = performance.now();
  if (a.transcend > 0 || a.dead || a.state === 'down' || a.state === 'hurt') return;
  if (now < LV.readyAt) { LV.poke = now; return; }
  if (a.mp < sp.mp) { floatText(w, a.x, a.y - 44, 'Not enough MP', '#7fb6ff', 8); a.mpShort = { at: now, need: sp.mp }; return; }
  a.mp -= sp.mp; LV.readyAt = now + sp.cd * (1 - (a.cdr || 0) / 100); LV.castAt = now; LV.cdMax = sp.cd * (1 - (a.cdr || 0) / 100);
  // (the Training Hall's practice board logs the cast: training.js)
  if (typeof tpLog === 'function') tpLog(w, sp, '4');
  if (typeof TPRAC === 'object') TPRAC.lv = true;
  try { castSpell(w, a, sp, a.combo > 0 && a.comboT > 0 ? Math.min(10, a.combo) : 0); } finally { if (typeof TPRAC === 'object') TPRAC.lv = false; }
  lvSkillPose(a);
}
// THE HERO'S SPECIAL MOVE (2026-12-08, the user: "i dont think all the characters are using theyre full sprite attack
// animation"; BUILD IT): every hero sheet has a special move of its own (the 'skill' animation: the Paladin's charging leap,
// Lu's great slash, Daza's leap, Ecne's bazooka, a power burst for the others) that nothing played. A level card's big cast
// now plays it, whole, sped up to fit at most LV_POSE.max ms; the hero can't be hurt while it plays (it holds them in place).
// (heroes on a sheet of their own — Chef Daddy, OmegaKingX, the Archer, the Iron Sentinel — have no such frames: they keep the cast)
const LV_POSE = { max: 1100 };
function lvSkillPose(a) {
  const C = a && CLASSES[a.cls];
  if (!C || a.kind !== 'player' || a.state !== 'cast' || a.dash || C.sheet || C.bodySheet || C.mon) return;
  const A = actorAnims(a); if (!A.skill || !A.skill.some(s => s && s.length)) return;
  setAnim(a, 'skill'); const ms = Math.min(LV_POSE.max, animLen(a, 'skill'));
  a.castLen = Math.max(a.castLen || 0, ms); fitAnim(a, 'skill', ms); a.invuln = Math.max(a.invuln || 0, a.castLen);
}
// where the level slot works: out in the world, and in the Training Hall's PRACTICE (2026-12-05, the user: "make sure level
// cards is also able to be used in training if unlocked"); duels and the other drills keep it resting (levelcast.js)
const lvSlotScene = (g, w) => !!g && (g.scene === 'world' || (g.scene === 'arena' && !!(w && w.train && w.train.practice)));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor), g = window.GAME;
  if (g && (LV.normT = (LV.normT || 0) - dt) <= 0) { LV.normT = 500; lvNormalize(g.profile); }   // (the rules hold even between saves)
  if (g && lvSlotScene(g, w) && !g.menu && w === g.world && w.player && (hit(LV.key, LV.key2) || lvTap)) lvCast(g, w, w.player);
  lvTap = false; return r;
}; }
// THE HUD: the level slot left of the spell bar, with its key under it; a tap on it casts
{ const base = drawSpellBar; drawSpellBar = (a, keysLbl, cx, y, now) => {
  base(a, keysLbl, cx, y, now);
  const g = window.GAME; if (!g || !lvSlotScene(g, g.world) || a !== (g.world && g.world.player)) return;
  const pr = g.profile, c = lvCard(pr), s = SLOT, gap = 5, side = 30 + 3 * s + 2 * gap, x = Math.min(cx - side - 10 - s - 8 - LV.gap, VW / 2 - 154 - s - 8), sy = y;   // (left of the ITEMS bring-back button, beltmove.js DESK_BTN at VW/2 - 154, so they never overlap)
  // (2026-12-09, the user: "make pet and number 4 lign up": the pet button, pet.js drawPetButton, sits just left of this slot)
  LV.hud = { x, y: sy, s, t: performance.now() };
  const sp = c && cardSpell(c), t = performance.now(), left = Math.max(0, LV.readyAt - t);
  const mp0 = monsterPreview; if (c) monsterPreview = (spId, bx, by, bw, bh, ...rest) => (spId === c.sp ? lvBlock(c, x, sy, s) : mp0(spId, bx, by, bw, bh, ...rest));   // (the card's block in place of its creature)
  try { skillSlot(x, sy, s, c, sp && sp.el, now, { cd: left > 0 && LV.cdMax ? left / LV.cdMax : 0, cdText: left > 0 ? (left / 1000).toFixed(1) : '', noMp: sp && a.mp < sp.mp,
    mp: sp ? sp.mp : null, key: LV.label, popT: LV.castAt, pokeT: LV.poke }); } finally { monsterPreview = mp0; }
  // (the goddess portrait that was drawn here for the goddess cards is replaced by the block for every level card)
  ctx.strokeStyle = LV.col; ctx.lineWidth = 1; rrect(ctx, x - 1.5, sy - 1.5, s + 3, s + 3, 4); ctx.stroke();   // (a violet ring: the level slot)
  if (!c) text('LEVEL', x + s / 2, sy + s / 2, 'rgba(200,170,255,0.5)', 5.5);
  if (clicked(x, sy, s, s)) lvTap = true;
}; }
// the level-card block: the card's own colours (hsInk), an ∞ on top and its level under it
function lvBlock(c, x, y, s) {
  const ink = typeof hsInk === 'function' ? hsInk(c) : { top: '#fff', mid: LV.col, line: '#1a0a2a' };
  ctx.save(); rrect(ctx, x + 1, y + 1, s - 2, s - 2, 3); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + s); g.addColorStop(0, hexA(ink.mid, 0.55)); g.addColorStop(1, ink.line);
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = hexA(ink.top, 0.5); ctx.lineWidth = 0.8; rrect(ctx, x + 3, y + 3, s - 6, s - 6, 2); ctx.stroke();
  if (typeof hsInfinity === 'function') hsInfinity(x + s / 2, y + s * 0.36, s * 0.22, Math.max(1, s * 0.07), ink.top);
  const L = `LV ${(c.hl && c.hl.lv) || 1}`; text(L, x + s / 2, y + s * 0.7, '#ffffff', fitSize(L, s - 6, 7, 5));
  ctx.restore();
}

;
// ==== js/arcana2gift.js ====
'use strict';
// (loaded after main.js, which defines updateWorldScene; the cards themselves are in arcana2.js)
// A GIFT TO TRY ONE: every hero (new or old) gets one of the New Arcana once, at rank C, after about ARCANA2_GIFT.wait ms out in the
// world with no monster close and no menu open (not as an online guest). It flips in like a summoned card, with a note.
const ARCANA2_GIFT = { wait: 8000, tier: 3, calm: 200 };
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME, pr = G && G.profile, w = G && G.world, p = w && w.player;
    // (FIRST 15 MINUTES, 2026-11-08: a brand-new hero used to get this 8 s into their first walk, with the 'gold dot' tip right
    // after, before summons or ranks meant anything. It now waits until SUMMON has opened (unlocks.js: Lv 6 or the first
    // Guardian) and for a quiet moment: no journey card, level-up or other card flipping in)
    if (pr && !pr.arcana2Gift && G.scene === 'world' && !G.menu && p && !p.dead && !(G.net && G.net.role === 'guest')
      && (typeof unlocked !== 'function' || unlocked(pr, 'summon')) && !G.goalCard && !G.levelFx && !(G.reveals && G.reveals.length)
      && !w.actors.some(a => a.kind === 'monster' && !a.dead && !a.ally && !a.pet && Math.hypot(a.x - p.x, a.y - p.y) < ARCANA2_GIFT.calm)) {
      G.a2T = (G.a2T || 0) + dt;
      if (G.a2T >= ARCANA2_GIFT.wait) {
        const c = makeCard(pick(Object.keys(ARCANA2)), ARCANA2_GIFT.tier); pr.arcana2Gift = c.sp;
        if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
        if (G.reveals) G.reveals.push({ card: c, t: 0 });
        G.toast(`A gift from the Card Oracle: ${SPECIES[c.sp].name}, one of ${Object.keys(ARCANA2).length} new Arcana · find the rest in Summons, hoards and from bosses`, '#d8c8ff');
        G.save();
      }
    }
    return r;
  };
}
// ARCANA COLLECTING: every Arcana kind you have ever held is remembered (pr.arcanaSeen, checked once a second out in the world,
// so a summon counts as soon as you step back out). Every tenth kind pays Summon coins (ARCANA_MILES.coins x the count: 10 coins
// at 10 kinds … 50 at 50), once each; a hero who already holds many is paid for each tenth they have passed. The Arcanist title
// comes at 30 kinds (titles.js picks it up). The Monster Book's ARCANA tab shows the next reward (arcanabook.js).
const ARCANA_MILES = { every: 10, coins: 1, title: 30 };
const arcanaSeenCount = pr => Object.keys((pr && pr.arcanaSeen) || {}).length;
function arcanaSeenTick(game) {
  const pr = game.profile; if (!pr) return;
  const S = pr.arcanaSeen = pr.arcanaSeen || {}, before = Object.keys(S).length;
  for (const c of [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])]) if (c && c.sp && SPECIES[c.sp] && SPECIES[c.sp].arcana && ARCANA_CARDS.includes(c.sp)) S[c.sp] = 1;
  if (Object.keys(S).some(id => ARCANA2[id]) && typeof tipEvent === 'function' && !(pr.tips && pr.tips.newmove)) tipEvent(game, 'newmove');   // (the first card with a gold dot: what it means)
  const n = Object.keys(S).length; if (n === before && (pr.arcanaPaid || 0) >= Math.floor(n / ARCANA_MILES.every) * ARCANA_MILES.every) return;
  let paid = pr.arcanaPaid || 0;
  for (let m = paid + ARCANA_MILES.every; m <= n; m += ARCANA_MILES.every) {
    const coins = m * ARCANA_MILES.coins; pr.coins = (pr.coins || 0) + coins; paid = m;
    game.toast(`Arcana collection: ${m} kinds! +${coins} Summon coins`, '#d8c8ff');
  }
  pr.arcanaPaid = paid; game.save();
}
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME;
    if (G && G.profile && G.scene === 'world' && !(G.net && G.net.role === 'guest')) { G.arcT = (G.arcT || 0) + dt; if (G.arcT >= 1000) { G.arcT = 0; arcanaSeenTick(G); } }
    return r;
  };
}
if (!TITLE_BY.arcanist) {
  const t = { id: 'arcanist', name: 'Arcanist', tier: 2, how: `Hold ${ARCANA_MILES.title} different Arcana (in all)`, prog: pr => [Math.min(ARCANA_MILES.title, arcanaSeenCount(pr)), ARCANA_MILES.title] };
  TITLE_LIST.push(t); TITLE_BY.arcanist = t; TITLE_PASSIVES.arcanist = ['mana', 'barrier', 'crit'];
}
// the deck grows with your level (deckplus.js deckMax): a toast the first time each new place opens
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const r = uw(dt), G = window.GAME, pr = G && G.profile;
    if (pr && typeof deckMax === 'function' && G.scene === 'world') { const n = deckMax(pr); if (pr.deckMaxSeen == null) pr.deckMaxSeen = n; else if (n > pr.deckMaxSeen) { pr.deckMaxSeen = n; G.toast(`Your deck grows: it now holds ${n} cards`, '#ffd860'); G.save(); } }
    return r;
  };
}
// DRAW PILE (deckplus.js): the card coming next sits on a small dark label at the spell bar's top-left corner
{
  const dsb = drawSpellBar;
  drawSpellBar = (a, keysLbl, cx, y, now) => {
    const r = dsb(a, keysLbl, cx, y, now), G = window.GAME, pr = G && G.profile, w = G && G.world;
    if (pr && pr.drawPile && w && a === w.player && G.scene === 'world' && typeof drawPileInit === 'function') {
      drawPileInit(pr, a); const u = a.pile[0], c = u && pr.cards.find(q => q.uid === u);
      const t = c ? `NEXT: ${SPECIES[c.sp] ? SPECIES[c.sp].name : 'card'} · ${a.pile.length} in pile` : 'NEXT: — (deck has no more)', W = (30 + 3 * SLOT + 2 * 5) * 2, x0 = cx - W / 2 - 10, tw = textW(t, 7) + 10;
      ctx.fillStyle = 'rgba(22,15,9,0.92)'; rrect(ctx, x0, y - 24, tw, 12, 3); ctx.fill(); text(t, x0 + tw / 2, y - 18, '#ffd860', 7);
      const F = a.drawFlip, k = F ? (now - F.t) / 320 : 1;   // a card just drawn into a slot: the slot flips (a white sheen that narrows to its middle) for a third of a second
      if (k < 1) { const sx = cx - W / 2 + F.slot * (SLOT + 5), sw = SLOT * Math.abs(Math.cos(k * Math.PI)); ctx.save(); ctx.globalAlpha = 0.55 * (1 - k); ctx.fillStyle = '#ffffff'; rrect(ctx, sx + (SLOT - sw) / 2, y, sw, SLOT, 3); ctx.fill(); ctx.restore(); }
    }
    return r;
  };
}
// NEW CARD, NEW SYNERGY: when a card you pick up joins your deck and turns a synergy on, the gold synergy note follows; when your
// deck is full but the new card could finish a synergy by swapping out a spare card, a soft note says so (H on the Spell Deck page).
if (window.GAME && typeof deckFinishSwap === 'function') {
  const pk = GAME.pickup;
  GAME.pickup = function (d) {
    if (!d || d.kind !== 'card' || !this.profile || !d.item || d.item.fusion) return pk.call(this, d);
    const pr = this.profile, synB = deckSynText(deckSynergy(pr)), r = pk.call(this, d);
    try {
      if (pr.deck.includes(d.item.uid)) deckSynNote(this, synB);
      else if (pr.cards.includes(d.item)) { const B = deckFinishSwap(pr, [d.item]); if (B) this.toast(`${cardName(d.item)} could give you ${B.gain.map(synName).join(', ')} (H on the Spell Deck page finds the swap)`, '#9fe8ff'); }
    } catch (e) {}
    return r;
  };
}

;
//# sourceMappingURL=zch_18.js.map
