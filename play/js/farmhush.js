'use strict';
// A QUIETER FARM (2026-12-27, the user: "To many notifications for what happens at farm is to much"). What the farm does by itself (auto
// harvest, sprinklers, rain, replanting, the morning's chores, ripe crops, animals that are ready...) no longer shows a message each time:
// every line goes to the log (X), and one short line sums it up, at most once in FHUSH.every:
//   Farm: 12 Wheat, 3 Carrot, 5 watered, 4 replanted, animals ready
// What you do there by hand (tilling, planting, watering, picking, feeding) shares one row of the corner feed: the newest takes the place of
// the last (msgfeed.js, FHUSH.hand). Finds (a buried card, a new Farm Level) and "you can't" messages show as before.
const FHUSH = { every: 60000, wait: 4000, col: '#b8ff8a', Q: null, at: -1e9,
  auto: /^(Rain Charm: today|The sprinklers watered|Auto Harvest|The Silo filled|The Water Mill ground|Your bees made|This morning at the farm|Your dog dug up|Replanted \d|Golden Crops!|Golden Harvest: |Giant Crops!|Second Sprout: |Harvest Power|Sweet Dreams: |Godly Fisher caught|Ripe at the farm: |One of your farm animals has|\d+ of your farm animals have|Forager found more|Harvest: one more)/,
  hand: /^(Tilled |Planted |Watered the |Filled the watering can|Harvested |Dug up the |Fed |Collected \d|The \w+ is content|Gathered \d+ plot)/ };
function fhushAdd(game, s, col) {
  if (typeof logAdd === 'function') logAdd(game, s, col);
  const Q = FHUSH.Q && FHUSH.Q.pr === game.profile ? FHUSH.Q : (FHUSH.Q = { pr: game.profile, t: performance.now(), got: {}, wet: 0, seed: 0, fish: 0, ready: false, ripe: false, chores: 0 }); let m;
  if (/^(Auto Harvest|Golden Crops!)/.test(s)) for (const q of s.matchAll(/(\d+) × ([A-Z][A-Za-z' ]*?)(?=,| into|$)/g)) Q.got[q[2]] = (Q.got[q[2]] || 0) + +q[1];
  else if ((m = /watered (\d+)/.exec(s))) Q.wet += +m[1];
  else if ((m = /^Replanted (\d+)/.exec(s))) Q.seed += +m[1];
  else if ((m = /^Godly Fisher caught (\d+)/.exec(s))) Q.fish += +m[1];
  else if (/of your farm animals ha/.test(s)) Q.ready = true;
  else if (/^Ripe at/.test(s)) Q.ripe = true;
  else if (/^(The Silo|The Water Mill|Your bees|This morning|Your dog|Sweet Dreams|Giant Crops|Second Sprout|Golden Harvest: )/.test(s)) Q.chores++;
}
function fhushLine(Q) {
  const L = Object.entries(Q.got).sort((a, b) => b[1] - a[1]), out = L.slice(0, 2).map(([k, n]) => `${n} ${k}`); if (L.length > 2) out.push(`${L.slice(2).reduce((t, e) => t + e[1], 0)} more`);
  if (Q.ready) out.push('animals ready'); if (Q.ripe) out.push('crops ripe'); if (Q.fish) out.push(`${Q.fish} fish`); if (Q.wet) out.push(`${Q.wet} watered`); if (Q.seed) out.push(`${Q.seed} replanted`); if (Q.chores && !out.length) out.push('chores done');
  return out.length ? `Farm: ${out.join(', ')}` : '';
}
{ const base = drawToasts; drawToasts = (dt, ...a) => {
  const G = window.GAME, Q = FHUSH.Q, now = performance.now();
  if (G && Q && G.scene === 'world' && !G.menu && now - Q.t > FHUSH.wait && now - FHUSH.at > FHUSH.every) { FHUSH.Q = null; if (Q.pr === G.profile) { const s = fhushLine(Q); if (s) { FHUSH.at = now; G.toast(s, FHUSH.col); } } }
  return base(dt, ...a);
}; }
(function wait() {
  const g = window.GAME; if (!g || !g.toast) { setTimeout(wait, 200); return; }
  const t0 = g.toast;
  g.toast = function (str, col, ...a) { const s = String(str); if (this.profile && FHUSH.auto.test(s)) { fhushAdd(this, s, col); return; } return t0.call(this, str, col, ...a); };
})();
