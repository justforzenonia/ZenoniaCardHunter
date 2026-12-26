'use strict';
// REWARD CARDS THAT ARE NOT ALWAYS THE SAME (2026-12-26, the user: "im getting alot of the same cards ass Sss+ etc needs to be random",
// "reward wise", BUILD IT). Quests, rifts, the Tower, chapters, daily gifts and the rest picked from the 6 to 8 monsters of one land, so
// the high ranks kept handing out the same few cards.
//   rank S and up   any normal card in the game: every monster and its variants, the Arcana, the support cards and the villagers
//   below S         the land's own monsters, as before
//   both            cards you don't own at that rank yet come first, and the last RWC.last reward cards don't come again
// What a killed monster drops is still its own card, and no rank or chance changed. Raid bosses and OmegaKingX pay their own card on
// the first win and one of these after that (raids.js, netdungeon.js, martialgod.js).
const RWC = { from: 6, last: 20, all: null,
  // the kinds and how often each comes: monsters half the time (one of the 70, then its plain or one of its variant forms), so the
  // twelve colours of every monster don't crowd out the rest
  mix: { mon: 0.5, arcana: 0.22, npc: 0.18, support: 0.1 } };
// the normal cards: nothing that is one of a kind (raid, level, food and chef cards, the ones only a letter or a well gives)
function rwPool() {
  if (RWC.all) return RWC.all;
  const ok = id => { const S = SPECIES[id]; return !!(S && S.spell && !S.raid && !S.food && !S.chef && !S.own && id !== 'omega'); };
  const forms = {}; for (const id of Object.keys(SPECIES)) if (D.monsters[id] && ok(id)) { const b = SPECIES[id].base || id; (forms[b] = forms[b] || []).push(id); }
  return (RWC.all = { forms, mon: Object.keys(forms), arcana: ARCANA_CARDS.filter(ok), npc: NPC_CARD_IDS.filter(ok), support: SUPPORT_CARDS.filter(ok) });
}
// a reward card of this rank; pool: the land's cards, used below rank S
function rwCard(pool, tier) {
  const pr = window.GAME && GAME.profile, wide = tier >= RWC.from || !pool || !pool.length, W = rwPool();
  let L = pool, mon = false;
  if (wide) { let r = Math.random(), k = 'mon'; for (const q in RWC.mix) { if (r < RWC.mix[q]) { k = q; break; } r -= RWC.mix[q]; } mon = k === 'mon'; L = W[k]; }
  const forms = id => (mon && W.forms[id]) || [id];
  if (!pr) return makeCard(pick(forms(pick(L))), tier);
  const seen = pr.rwSeen = Array.isArray(pr.rwSeen) ? pr.rwSeen : [], own = new Set();   // (seen: the last reward cards, a monster's forms count as one)
  for (const c of [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])]) if (c && !c.fusion && c.tier >= tier) own.add(c.sp);
  // (a land has fewer cards than RWC.last: there only the latest half of it is held back)
  const late = new Set(seen.slice(-Math.min(RWC.last, Math.floor(L.length / 2)))), fresh = L.filter(id => !late.has(id)), base = fresh.length ? fresh : L;
  const neu = base.filter(id => forms(id).some(f => !own.has(f))), fam = pick(neu.length ? neu : base), F = forms(fam), Fn = F.filter(f => !own.has(f));
  seen.push(fam); if (seen.length > RWC.last) seen.splice(0, seen.length - RWC.last);
  return makeCard(pick(Fn.length ? Fn : F), tier);
}
