'use strict';
// THE HUB'S FIRST MOMENT TAKES NO TAPS (2026-12-22, the user: "CONTINUE goes to HUB always goes to HUB seems to be pressing more
// then once and that leads to also clicking invade"; BUILD IT). The title's CONTINUE button sits inside the hub's big INVADE tile
// (invasion.js INV_TILE), so a second tap, or a tap made again while a slow phone held the title, landed on INVADE the moment the
// hub came up. Now, for the hub's first HUBTAP.ms of shown time (m.t, which grows by at most 50 ms a frame, so a freeze cannot
// use it up), a tap or click on the hub does nothing. Keys still work. The same goes for a hub that comes back after Deck, Summon
// and the rest (main.js makes a fresh hubMenu then). Loaded last, so it wraps every other updateHub from outside.
const HUBTAP = { ms: 400 };
{
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (m && (m.t || 0) < HUBTAP.ms && mouse.click) mouse.click = false;
    return uh(game, m, dt);
  };
}
