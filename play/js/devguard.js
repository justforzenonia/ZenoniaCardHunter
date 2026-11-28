'use strict';
// DEV HEROES STAY OFF THE ONLINE BOARDS (2026-11-27, with dev.js "this PC only"): a hero that has ever had the dev panel
// (devHero: pr.dev set, or the OmegaKingX class) never posts to the online ranking or the shared market; reading them is fine.
// (Loaded after rank.js and market.js, whose callers it wraps.)
{
  const blocked = body => !!(body && window.GAME && typeof devHero === 'function' && devHero(GAME.profile));
  if (typeof rankCall === 'function') { const b = rankCall; rankCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
  if (typeof mktCall === 'function') { const b = mktCall; mktCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
}
