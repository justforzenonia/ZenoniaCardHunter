'use strict';
// THE KIND CARD (2026-11-26, the user: "do all 4"): the Thank You card (thankyou.js) keeps its silly, strong spell, and becomes the
// card that looks after you:
//   GRATITUDE      every letter you say THANK YOU to (mail.js) gives the card TYK.grat growth, like kills do, wherever the card is.
//   FAN MAIL       from level TYK.fanLv the little slime writes to you itself, once a real day (mail.js mailCalendar), badly spelled,
//                  with a gift that grows with its level.
//   NOT YET!       with the card in your deck or spells, a blow that would knock you out leaves you on your feet at TYK.saveHp of
//                  your HP instead: the slime bows in the way, hearts float up. Once every TYK.saveCd of real time; never in the
//                  arena or a duel. pr.tySaveAt = when it last saved you.
//   THANKS, FRIEND THANK YOU! also heals a co-op friend near you (the same share it heals you) and thanks them in words over their head.
const TYK = { grat: 10, fanLv: 8, saveHp: 0.15, saveCd: 10 * 60000, saveInv: 2000, friendR: 160 };
const tyCard = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.hl && hsTheme(c) === 'thanks');
const tyLive = pr => { const c = (pr.cards || []).find(c2 => c2 && c2.hl && hsTheme(c2) === 'thanks'); return c && [...(pr.deck || []), ...(pr.spells || [])].includes(c.uid) ? c : null; };

// ---- GRATITUDE: thanking a letter grows the card
function tyGratitude(game, n) {
  const pr = game.profile, c = pr && tyCard(pr); if (!c || !(n > 0)) return 0;
  const H = c.hl, add = TYK.grat * n; H.lv = H.lv || 1; H.k = (H.k || 0) + add;
  while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, game.world, c); }
  game.save(); return add;
}
{
  const ul = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, was = L && L.thanked;
    ul(game, m);
    if (L && !was && L.thanked) {
      L.grat = tyGratitude(game, L.list.filter(mailHasGifts).length);
      if (!L.all && L.list[0].from === 'the little slime') L.thanked.reply = pick(TY_SLIME_REPLY);
    }
  };
  const dl = drawLetter;
  drawLetter = (game, m, now) => {
    dl(game, m, now);
    const L = m.open; if (!L || !L.grat || !L.thanked) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, (now - L.thanked.at - 500) / 400); if (ctx.globalAlpha > 0) text(`Your Thank You card grew a little (+${L.grat})`, VW / 2, LETTER.y + LETTER.h - 40, '#ffb8e0', 7); ctx.restore();
  };
}

// ---- FAN MAIL: once a day from level 8, the slime's own letter
const TY_FAN = [
  'dear frend. i lernd to rite!! thank yu for being my frend. here is a presant. i did not eat it. (much)',
  'hi its me the slime. i bowd to a tree today by mistake. it did not bow bak. yu are better than a tree. love, slime',
  'dear hunter, i am rly proud of yu. i saved yu a snak. it is a bit squishy becaus i am a slime. sorry',
  'THANK YU!!! (i dont know for what. just in genral.) see yu tomorow!!',
  'i coundted all yur kills today. i lost count at 7. thats a lot. here is a gift for the rest of them',
];
const TY_SLIME_REPLY = ['*happy wobble*', 'yu said thank yu to ME?? *wobbles a lot*', '*bows so low it falls over*', 'no thank YU!!'];
const TY_FAN_FOOD =['tart', 'warmmilk', 'carrotcake', 'compote', 'cheesetoast', 'pumpsoup'];
function tyFanMail(game, t) {
  const pr = game.profile, c = pr && tyCard(pr), L = c ? c.hl.lv || 1 : 0; if (L < TYK.fanLv) return null;
  const day = dayNo(t), food = TY_FAN_FOOD[((day % TY_FAN_FOOD.length) + TY_FAN_FOOD.length) % TY_FAN_FOOD.length];
  return sendMail(game, { from: 'the little slime', title: 'Fan mail from the little slime', text: TY_FAN[((day % TY_FAN.length) + TY_FAN.length) % TY_FAN.length],
    gifts: { gold: 100 * L, coins: Math.min(10, Math.floor(L / 4)), items: { [food]: 1 + Math.floor(L / 10) } } });
}
{
  const mc = mailCalendar;
  mailCalendar = (game, t = Date.now()) => { const pr = game.profile, fresh = pr && pr.mailDay !== dayNo(t); mc(game, t); if (fresh) tyFanMail(game, t); };
}

// ---- NOT YET!: the slime catches a knock-out blow
function tySave(world, a) {
  const game = window.GAME, pr = game && game.profile;
  if (!pr || a !== world.player || a.coop2 || a.netGid || world.arena || a.duelLive || !tyLive(pr)) return false;
  if (pr.tySaveAt && Date.now() - pr.tySaveAt < TYK.saveCd) return false;
  pr.tySaveAt = Date.now();
  a.dying = false; a.dead = false; a.hp = Math.max(1, Math.round(a.maxHp * TYK.saveHp)); a.z = 0; a.vz = 0; a.vx = a.vy = 0;
  a.state = 'down'; a.downT = 700; setAnim(a, 'down', true); a.invuln = Math.max(a.invuln || 0, TYK.saveInv);
  const fx = (k, x, y, s, d) => { const f = typeof vfxAt === 'function' && vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  fx('xf_heart', a.x, a.y - 36, 0.9, 0); fx('xf_heart', a.x - 14, a.y - 26, 0.6, 160); fx('xf_heart', a.x + 14, a.y - 26, 0.6, 300);
  world.rings.push({ x: a.x, y: a.y, r: 34, t: 0, col: '#ffb8e0' });
  floatText(world, a.x, a.y - 52, 'not yet!', '#ffb8e0', 9);
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 880].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.045)); }
  game.toast('The little slime bowed in the way: back on your feet! (again in 10 minutes)', '#ffb8e0');
  game.save(); return true;
}
{
  const k0 = kill;
  kill = (world, a) => { if (a && a.kind === 'player' && tySave(world, a)) return; return k0(world, a); };
}

// ---- THANKS, FRIEND: the spell heals a co-op friend near you too
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const r = base(world, a, sp, link, boost);
    if (sp && sp.sx === 'thanks' && a && a.kind === 'player') {
      const foes = new Set(enemiesOf(world, a)), share = TY.heal + (sp.hlv || 1) * 0.005;
      for (const o of world.actors) {
        if (o === a || o.kind !== 'player' || o.dead || o.dying || foes.has(o) || dist(o, a) > TYK.friendR) continue;
        world.timers.push({ t: 350, fn: () => { if (!o.dead) { heal(world, o, Math.round(o.maxHp * share)); floatText(world, o.x, o.y - 44, 'thank you, friend!', '#ffb8e0', 8); const f = vfxAt('xf_heart', o.x, o.y - 30, 0.7, {}); if (f) world.fx.push(f); } } });
      }
    }
    return r;
  };
}
