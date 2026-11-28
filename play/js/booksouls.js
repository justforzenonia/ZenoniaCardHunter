'use strict';
// MONSTER BOOK SOULS (2026-11-26, end game with Souls; the user: "next"). The Monster Book (book.js) now pays Souls too, so every new
// monster you meet feeds Soul Awakening, Engraving and the Hall of Echoes:
//   each new page          +BKS.page Souls
//   every BKS.every pages  +BKS.bonus(n) Souls more (on top of the book's own coins and gold)
//   a whole zone's pages   +BKS.zone Souls (on top of the book's zone prize)
// Pages filled before this came in are paid once, by letter (mail.js; the gift carries Souls): BKS.key in pr.mailKeys.
const BKS = { page: 5, every: 10, bonus: n => 5 * n, zone: 500, key: 'bookSouls', col: '#6affc0' };
const bksOwed = (pages, zones) => pages * BKS.page + Array.from({ length: Math.floor(pages / BKS.every) }, (_, i) => BKS.bonus((i + 1) * BKS.every)).reduce((a, b) => a + b, 0) + zones * BKS.zone;
{
  const base = mbookKill;
  mbookKill = (game, sp, where) => {
    const pr = game.profile, first = pr && sp && SPECIES[sp] && !(pr.book || {})[sp], z0 = pr ? Object.keys(pr.bookZones || {}).length : 0;
    const r = base(game, sp, where); if (!first || !pr.book || !pr.book[sp]) return r;
    const n = Object.keys(pr.book).length, z1 = Object.keys(pr.bookZones || {}).length;
    let add = BKS.page; if (n % BKS.every === 0) add += BKS.bonus(n); if (z1 > z0) add += BKS.zone * (z1 - z0);
    pr.souls = (pr.souls || 0) + add;
    if (add > BKS.page) game.toast(`Monster Book: +${add} Souls (${pr.souls})`, BKS.col);
    return r;
  };
}
// the back pay: a letter once, for the pages already in the book
function bksBackPay(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[BKS.key]) return;
  const pages = Object.keys(pr.book || {}).length, zones = Object.keys(pr.bookZones || {}).length, souls = bksOwed(pages, zones);
  if (!pages) { pr.mailKeys = pr.mailKeys || {}; pr.mailKeys[BKS.key] = 1; return; }
  sendMail(game, { key: BKS.key, from: 'the Monster Book', title: 'Your Monster Book pays in Souls now', gifts: { souls },
    text: `Every monster you meet is worth a little more now: ${BKS.page} Souls for each new page, more every ${BKS.every} pages and ${BKS.zone} for a whole zone. You have ${pages} pages already, so here are the Souls they would have paid.` });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); bksBackPay(game); return r; }; }
