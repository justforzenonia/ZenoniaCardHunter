'use strict';
// D5 (2026-11-27): COMPACT SAVES. Cards and gear were written into the save in full: every card {"uid":..,"sp":..,"tier":..} and
// every piece of gear with all its long key names, up to 200 cards, 80 gear and 500 more cards in Storage at home. Now the SAVED
// form (core.js saveJson: the browser save, the backups, the disk copy, the app's own copy, the online backup, EXPORT SAVE)
// writes them short, and every load expands them again before anything else sees them, so the hero in play is exactly as before.
//   a card  [uid, sp, tier]          (sp 0 when the card has none, a fusion) + { its other fields } when it has any
//   a gear  [uid, slot, tier, stats] (slot as its number in SAVEPACK.slots) + { its other fields, under short names }
//   a gear bonus { id, tier, mul: 1 } -> [id, tier] ([id, tier, mul] when mul is not 1)
// Only pr.cards, pr.gear, pr.storage.cards and pr.storage.gear are packed; a packed save says so with _zc: 1 at its top. A save
// without _zc (every save made before this) loads exactly as it always did. Anything that does not fit the short form exactly
// (an unknown shape, a field whose name would clash with a short name) stays written in full, so the round trip is always exact.
// Loaded right after core.js (boot.js FILES); no other game code is needed here (tools/test/savepack_test.js runs it in node).
const SAVEPACK = {
  v: 1,
  slots: ['head', 'body', 'weapon', 'accessory', 'boots', 'trinket'],
  // gear fields under short names (the rest keep their own)
  gk: { name: 'n', icon: 'i', look: 'l', cls: 'c', bonus: 'b', q: 'q', set: 's' },
  gu: null,
};
SAVEPACK.gu = Object.fromEntries(Object.entries(SAVEPACK.gk).map(([k, v]) => [v, k]));
const spPlain = o => !!o && typeof o === 'object' && !Array.isArray(o);
// one card, short; null when it does not fit (it is then written in full)
function spPackCard(c) {
  if (!spPlain(c) || typeof c.uid !== 'string' || typeof c.tier !== 'number' || !(c.sp === undefined || typeof c.sp === 'string')) return null;
  const out = [c.uid, c.sp === undefined ? 0 : c.sp, c.tier], ex = {};
  let more = false;
  for (const k in c) {
    if (k === 'uid' || k === 'sp' || k === 'tier' || c[k] === undefined) continue;
    let v = c[k];
    // (a fusion's own cards are packed the same way)
    if (k === 'fusion' && Array.isArray(v)) { v = spPackList(v, spPackCard); if (!v) return null; }
    ex[k] = v; more = true;
  }
  if (more) out.push(ex);
  return out;
}
function spUnpackCard(a) {
  const c = { uid: a[0] };
  if (a[1] !== 0) c.sp = a[1];
  c.tier = a[2];
  const ex = a[3];
  if (spPlain(ex)) for (const k in ex) c[k] = k === 'fusion' && Array.isArray(ex[k]) ? spUnpackList(ex[k], spUnpackCard) : ex[k];
  return c;
}
function spPackBonus(L) {
  const out = [];
  for (const b of L) {
    if (Array.isArray(b)) return null;
    const ks = spPlain(b) ? Object.keys(b).filter(k => b[k] !== undefined) : null;
    if (ks && ks.length === 3 && typeof b.id === 'string' && typeof b.tier === 'number' && typeof b.mul === 'number') out.push(b.mul === 1 ? [b.id, b.tier] : [b.id, b.tier, b.mul]);
    else out.push(b);
  }
  return out;
}
const spUnpackBonus = L => L.map(b => (Array.isArray(b) ? { id: b[0], tier: b[1], mul: b.length > 2 ? b[2] : 1 } : b));
function spPackGear(g) {
  if (!spPlain(g) || typeof g.uid !== 'string' || typeof g.slot !== 'string' || typeof g.tier !== 'number' || !spPlain(g.stats)) return null;
  const si = SAVEPACK.slots.indexOf(g.slot), out = [g.uid, si >= 0 ? si : g.slot, g.tier, g.stats], ex = {};
  let more = false;
  for (const k in g) {
    if (k === 'uid' || k === 'slot' || k === 'tier' || k === 'stats' || g[k] === undefined) continue;
    const sk = SAVEPACK.gk[k] || k;
    // (a field of its own whose name is one of the short names: this piece is written in full)
    if (!SAVEPACK.gk[k] && SAVEPACK.gu[k]) return null;
    let v = g[k];
    if (k === 'bonus' && Array.isArray(v)) { v = spPackBonus(v); if (!v) return null; }
    ex[sk] = v; more = true;
  }
  if (more) out.push(ex);
  return out;
}
function spUnpackGear(a) {
  const g = { uid: a[0], slot: typeof a[1] === 'number' ? SAVEPACK.slots[a[1]] : a[1], tier: a[2], stats: a[3] };
  const ex = a[4];
  if (spPlain(ex)) for (const sk in ex) { const k = SAVEPACK.gu[sk] || sk; g[k] = k === 'bonus' && Array.isArray(ex[sk]) ? spUnpackBonus(ex[sk]) : ex[sk]; }
  return g;
}
// a list: each item packed when it fits, kept whole when not; null when the list holds an array (that could not be told apart)
function spPackList(L, f) {
  const out = new Array(L.length);
  for (let i = 0; i < L.length; i++) { const x = L[i]; if (Array.isArray(x)) return null; const p = f(x); out[i] = p || x; }
  return out;
}
const spUnpackList = (L, f) => L.map(x => (Array.isArray(x) ? f(x) : x));
// the form a hero is written in: a new top-level object (the hero itself is never changed), or the hero as it is when it is
// already packed or does not fit
function savePack(s) {
  if (!spPlain(s) || s._zc) return s;
  try {
    const o = Object.assign({}, s);
    if (Array.isArray(s.cards)) { o.cards = spPackList(s.cards, spPackCard); if (!o.cards) return s; }
    if (Array.isArray(s.gear)) { o.gear = spPackList(s.gear, spPackGear); if (!o.gear) return s; }
    if (spPlain(s.storage)) {
      const st = o.storage = Object.assign({}, s.storage);
      if (Array.isArray(st.cards)) { st.cards = spPackList(st.cards, spPackCard); if (!st.cards) return s; }
      if (Array.isArray(st.gear)) { st.gear = spPackList(st.gear, spPackGear); if (!st.gear) return s; }
    }
    o._zc = SAVEPACK.v;
    return o;
  } catch (e) { console.warn('Save packing skipped', e); return s; }
}
// a packed hero expanded in place (and returned); anything else is returned untouched
function saveUnpack(pr) {
  if (!spPlain(pr) || pr._zc !== SAVEPACK.v) return pr;
  if (Array.isArray(pr.cards)) pr.cards = spUnpackList(pr.cards, spUnpackCard);
  if (Array.isArray(pr.gear)) pr.gear = spUnpackList(pr.gear, spUnpackGear);
  if (spPlain(pr.storage)) {
    if (Array.isArray(pr.storage.cards)) pr.storage.cards = spUnpackList(pr.storage.cards, spUnpackCard);
    if (Array.isArray(pr.storage.gear)) pr.storage.gear = spUnpackList(pr.storage.gear, spUnpackGear);
  }
  delete pr._zc;
  return pr;
}
