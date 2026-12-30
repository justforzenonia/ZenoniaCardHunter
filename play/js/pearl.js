'use strict';
// PEARL NAMES (2026-12-22, raid update item 10; the user picked "C · PEARL" from _mockups/raid_update/ru_10_regressed_names.jpg).
// A hero who has walked through the Regression gate (regression.js, pr.regress.n) wears a pearl name: white letters, a gold rule
// under them, and a small round seal with how many times they have regressed. It shows over that hero's head (only regressed
// heroes get a name there; friends online see it too), on the HUD plate (hud.js), on the ranking rows (rank.js; the server keeps
// the count as rg, tools/serve.py rank_rg) and in the online raid's party panel (onlineraid.js). Everyone else is unchanged.
const PEARL = { ink: '#fffaf0', rule: '#ffd23f', fade: 'rgba(255,210,90,0.5)', ring: '#ffffff', seal: 'rgba(12,8,5,0.92)' };
const pearlRg = pr => (pr && pr.regress && pr.regress.n) || 0;
const pearlSealR = (n, size) => Math.max(5, size * 0.62) + (n >= 10 ? 1.4 : 0);
// the room a pearl name takes: its letters, a gap, the seal
const pearlW = (s, size, n) => textW(s, size) + 3 + pearlSealR(n, size) * 2;
function pearlName(s, x, y, size, n, align = 'left') {
  const w = textW(s, size), r = pearlSealR(n, size), tot = w + 3 + r * 2, x0 = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  text(s, x0, y, PEARL.ink, size, 'left');
  const ry = Math.round(y + size * 0.6);
  ctx.fillStyle = PEARL.rule; ctx.fillRect(x0, ry, w, 1);
  ctx.fillStyle = PEARL.fade; ctx.fillRect(x0 - 3, ry, 3, 1); ctx.fillRect(x0 + w, ry, 2, 1);
  const sx = x0 + w + 3 + r;
  ctx.fillStyle = PEARL.seal; ctx.beginPath(); ctx.arc(sx, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PEARL.ring; ctx.lineWidth = 0.9; ctx.stroke();
  text(String(n), sx, y + 0.4, '#ffffff', 7);
  return tot;
}
// how many times the hero playing actor a has regressed: this player, or a friend online (the host's copy of a guest's save, or
// a guest's copy of the host's and the other guests')
function pearlOf(a) {
  const G = window.GAME; if (!G || !a || a.kind !== 'player') return { n: 0 };
  if (G.world && a === G.world.player) return { n: pearlRg(G.profile), name: (G.profile && G.profile.look && G.profile.look.name) || 'Hero' };
  const N = G.net; if (!N || !a.netWho) return { n: 0 };
  const pr = N.role === 'host' ? (N.guests && N.guests[a.netWho] || {}).prof : a.netWho === 'h' ? N.host : (N.peers || {})[a.netWho];
  return { n: pearlRg(pr), name: a.label || (typeof netName === 'function' ? netName(pr) : 'Friend') };
}
// over the head, on a soft pill (world.js drawActor), drawn late like the title so trees and furniture never cover it: where the
// title badge would be (24 px over the head, above the buff tiles), or just above the badge for a hero who wears a title
function pearlOverHead(a, y) {
  const G = window.GAME; if (!G || G.scene !== 'world' || a.dead || a.dying || a.hidden) return;
  if (typeof bigTitleUp === 'function' && bigTitleUp() && a === (G.world && G.world.player)) return; const P = pearlOf(a); if (!P.n) return;
  const me = G.world && a === G.world.player, titled = me && typeof TITLE_BY === 'object' && G.profile && TITLE_BY[G.profile.title];
  const draw = () => {
    const size = 8, w = pearlW(P.name, size, P.n), ty = Math.round(y - (a.h || 28) * (a.scale || 1) - (titled ? 41 : 24));
    ctx.fillStyle = 'rgba(46,28,18,0.55)'; rrect(ctx, a.x - w / 2 - 5, ty - 7, w + 10, 15, 5); ctx.fill();
    pearlName(P.name, a.x, ty, size, P.n, 'center');
  };
  const W = G.world; if (W) (W.lateDraw = W.lateDraw || []).push(draw); else draw();
}
