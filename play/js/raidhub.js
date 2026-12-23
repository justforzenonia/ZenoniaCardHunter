// RAID ON THE HUB (2026-12-22, item 3 of the raid update, the user: "make the online HUB portrait peak people intrest"; asked
// whether that meant the ONLINE tile or the hero card, the user said "Both"; mock-up _mockups/raid_update/ru_3_hub_online_raid.jpg).
// - The ONLINE RAID tile: the Ashen Behemoth looms over four hunters seen from behind, in a warm ember glow, and a small plate
//   at the tile's foot says how many hunters are in raid rooms right now (tools/serve.py /net/raidcount, asked every 15 s
//   while the hub is up), its dot blinking softly while someone is there.
// - The hero card: a small raid medal beside the hero (the R token, RAID, your best clear or "no clear yet"), which glows in the
//   raid's colour while the ONLINE RAID tile is chosen.
// Everything here only draws: the hub's own code (pvp.js hubTile / drawHub) is unchanged and runs first.
const ORHUB = { sub: 'Four hunters · one boss · beat the clock', subShort: '4 hunters · 1 boss', every: 15000, n: null, rooms: 0, at: -1e9, busy: false, crew: [8, 7, 3, 4, 10, 1, 2] };

function orHubCount(now) {
  if (ORHUB.busy || now - ORHUB.at < ORHUB.every) return;
  ORHUB.busy = true; ORHUB.at = now;
  netApi('raidcount').then(j => { ORHUB.n = j && typeof j.hunters === 'number' ? j.hunters : null; ORHUB.rooms = (j && j.rooms) || 0; }, () => { ORHUB.n = null; })
    .finally(() => { ORHUB.busy = false; });
}

// the tile's picture: drawn on the right, under the tile's words (hubTile draws them after)
function orHubArt(T, on, locked, now, pr) {
  const x = T.x, y = T.y + (on ? -2 : 0), w = T.w, h = T.h;
  ctx.save(); rrect(ctx, x, y, w, h, 6); ctx.clip(); ctx.globalAlpha = locked ? 0.3 : on ? 1 : 0.8;
  // a warm ember glow behind the boss, breathing slowly
  const k = 0.5 + 0.5 * Math.sin(now / 1600), gx = x + w - 30, gy = y + 34;
  const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 62); g.addColorStop(0, `rgba(255,120,60,${0.34 + 0.08 * k})`); g.addColorStop(0.5, 'rgba(160,40,30,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  // the Behemoth, facing you, its head and shoulders above the hunters (a fixed frame: it stands still on the hub)
  const B = typeof orAshBank === 'function' ? orAshBank() : null;
  if (B) {
    const seq = (B.anims.idle || Object.values(B.anims)[0])[2] || (B.anims.idle || Object.values(B.anims)[0])[0], e = seq && seq[0];
    const rec = e && B.frames[e[0]];
    if (rec) { const s = Math.min(1, 44 / rec[3]); ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(B, e, Math.round(x + w - 30), Math.round(y + h - 26), { scale: s }); ctx.restore(); }
  }
  // the floor line and four hunters seen from behind, you second from the left
  ctx.fillStyle = 'rgba(10,6,4,0.55)'; ctx.fillRect(x + w - 70, y + h - 8, 70, 8);
  const crew = [pr.cls, ...ORHUB.crew.filter(c => c !== pr.cls && CLASSES[c])].slice(0, 4), order = [crew[1], crew[0], crew[2], crew[3]];
  order.forEach((c, i) => { if (c == null) return; try { drawPlayerPreview(c, c === pr.cls ? pr.look : null, null, 'idle', 0, x + w - 60 + i * 15, y + h - 3, 0.85, 0, true); } catch (e) {} });
  ctx.restore();
}
// the plate at the tile's foot: hunters in rooms right now
function orHubPlate(T, on, now) {
  const x = T.x, y = T.y + (on ? -2 : 0), n = ORHUB.n, live = n > 0;
  const s = n == null ? '2-4 hunters' : live ? `${n} in rooms` : 'Be the first!';
  const tw = textW(s, 7) + 20, px = x + 8, py = y + T.h - 15;
  ctx.fillStyle = 'rgba(10,6,8,0.85)'; rrect(ctx, px, py, tw, 11, 5.5); ctx.fill();
  ctx.strokeStyle = live ? 'rgba(255,130,110,0.7)' : 'rgba(200,170,110,0.45)'; ctx.lineWidth = 0.7; rrect(ctx, px + 0.4, py + 0.4, tw - 0.8, 10.2, 5); ctx.stroke();
  const dot = live ? (Math.sin(now / 520) > -0.3 ? '#ff6a5a' : '#8a3a32') : n == null ? '#c9a46a' : '#5ae8d8';
  ctx.fillStyle = dot; ctx.fillRect(px + 6, py + 4, 3, 3);
  text(s, px + 13, py + 5.8, '#ffffff', 7, 'left');
}
{
  const base = hubArt;
  hubArt = (o, T, on, locked, now, pr) => { if (o.id !== 'online') return base(o, T, on, locked, now, pr); try { orHubArt(T, on, locked, now, pr); } catch (e) { base(o, T, on, locked, now, pr); } };
}
// the medal beside the hero on the player card
function orHubMedal(game, m, now) {
  const pr = game.profile, S = orState(pr), C = HUB_L.card, sel = HUB_OPTS[m.cur] && HUB_OPTS[m.cur].id === 'online';
  const x = C.x + 6, y = C.y + 72, w = 32, h = 42, k = sel ? 0.5 + 0.5 * Math.sin(now / 600) : 0;
  ctx.save();
  if (sel) { ctx.shadowColor = hexA(OR_BOSS.col, 0.55 + 0.3 * k); ctx.shadowBlur = (5 + 4 * k) * RES; }
  ctx.fillStyle = 'rgba(10,8,16,0.86)'; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = sel ? hexA(OR_BOSS.col, 0.9) : 'rgba(200,170,110,0.5)'; ctx.lineWidth = sel ? 1 : 0.7; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  drawRTok(x + w / 2, y + 10, 13);
  text('RAID', x + w / 2, y + 23.5, sel ? OR_BOSS.col : '#ffe9a8', 7.5);
  const none = textW('no clear', 7) <= w - 4 ? 'no clear' : '-:--';   // (a phone's larger text: an empty best time)
  text(S.best ? orFmt(S.best) : none, x + w / 2, y + 34, S.best ? '#ffffff' : '#c9c1a8', 7);
}
{
  const base = drawHub;
  drawHub = (game, m, now) => {
    { const o = HUB_OPTS.find(q => q.id === 'online'), i = HUB_OPTS.indexOf(o); if (o && i >= 0) o.sub = textW('beat the clock', 6.5) <= HUB_BTN(i).w - 84 ? ORHUB.sub : ORHUB.subShort; }   // (a phone's larger text: three lines, never under the plate)
    base(game, m, now); try { orHubCount(now); if (!hubLocked(game.profile, 'online')) { orHubMedal(game, m, now); const i = HUB_OPTS.findIndex(o => o.id === 'online'); if (i >= 0) orHubPlate(HUB_BTN(i), m.cur === i, now); } } catch (e) {} };
}
{
  const o = HUB_OPTS.find(q => q.id === 'online'); if (o) o.sub = ORHUB.sub;
}
