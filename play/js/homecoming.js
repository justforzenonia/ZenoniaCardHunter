'use strict';
// THE EPILOGUE: CHAPTER VII · HOMECOMING (2026-11-27, the user: "lets do epilogue chapter"; it opens right after the ending).
// No fighting. When the whole story ends (the Sovereign fallen and Chapters V and VI complete) a letter from Grandpa comes. Then:
//   1. ELDERS    visit the Elder of each of the five towns, in any order. Each has new words for you now the seals are broken,
//                and gives you a KEEPSAKE for your house (in Decorate > PLACE; never sold in the catalogue). Their town hangs a
//                string of paper lanterns over the Elder's square once you have been.
//   2. PORCH     go home: Grandpa is there whatever the day, waiting for you.
//   3. FESTIVAL  that evening the whole of Hearthvale gathers at the fountain: a quiet night scene with small fireworks, and the
//                last page, HOMEWARD. It gives the last keepsake, the Homeward Lantern.
// It begins after Chapter VI · The Last Light (batch 5 item 7: hcStoryOver; before, it began beside Chapters V and VI). Kept in pr.homecoming = { step, towns: { i: day }, at }.
const HC = { col: '#ffc9a8', edge: '#3a2010', lines: 3, near: 60,
  keep: [
    { id: 'kmoss', name: 'Mossbrook Lantern', art: '034:0', comfort: 4 },
    { id: 'kdusk', name: 'Duskhollow Dawn', b: 28, comfort: 4 },
    { id: 'kcloud', name: 'Cloudhold Banner', art: '038', n: 10, ms: 130, comfort: 4 },
    { id: 'kfrost', name: 'Frostmere Rug', b: 54, comfort: 4, flat: true },
    { id: 'kmirage', name: 'Mirage Spring Pool', art: '032:1', comfort: 4, flat: true, s: 0.7 },
    { id: 'khome', name: 'Homeward Lantern', art: '034:0', comfort: 6 },
  ],
  // what each Elder says now (by OUTPOSTS index: Mossbrook, Duskhollow, Cloudhold, Frostmere, Mirage Springs)
  elders: [
    ['There you are. The whole village has been talking about nothing else.',
     'The woods are only woods again. The children went berry picking yesterday and came home before dark, laughing.',
     'Take this lantern. We hung one in every window the night you broke the last seal. Keep it lit, hunter.'],
    ['Duskhollow used to wake to fog that never lifted. This week we had a sunrise. A real one, gold all the way down the valley.',
     'Half the town stood in the street to watch it. Old Merrin cried. She says it was the cold. It was not the cold.',
     'I had it painted, so you would see it too. Hang it somewhere you wake up.'],
    ['The forge has not been this busy in my lifetime. Not swords, mind. Ploughs, hinges, bells. Peaceful work.',
     'The smiths asked me to give you this. They stitched it themselves, on their days off, and argued about every colour.',
     'Come up and see the sparks some evening. They look like little stars over the cliffs.'],
    ['The ice on the lake let go in the night. You could hear it singing, all the way to the hills.',
     'There is grass by the frost gate now. Grass! We keep going out just to stand on it.',
     'Here: a rug from our weavers. It is warm. Everything here is a little warmer now.'],
    ['The springs run clear again, and the pond sings when the wind goes over it. I did not know it could do that.',
     'The travellers are back, too. Tents all along the dunes, music every night.',
     'A little of the spring, for your house. It will not dry up. Nothing here does any more.'],
  ],
  letter: 'Hunter, I hear it is over. Truly over this time: the Raid Herald says the last of that fire went out when the Maw fell. I knew you would do it, though I did not sleep much while you were at it. The Elders of all five towns keep sending me word that they want to see you, so go and let them make a fuss of you. Then come home. I will be on the porch. Grandpa',
  porch: ['There you are. Sit down, sit down. Let me look at you.',
    'All five towns? They will be talking about you for a hundred years. Your grandmother would have liked that. She liked a fuss.',
    'You know what I thought about, the whole time you were gone? Not the seals. Not the Sovereign. Just this porch, and you coming up the road.',
    'Tonight the town is having a little festival at the fountain. Nothing grand. Lanterns, a few fireworks, too much soup. Go on ahead. I will be right behind you.'],
  festival: ['The lanterns go up one by one, and the whole of Hearthvale comes out to watch.',
    'The five Elders came down the long roads to be here. Grandpa saved you a seat by the fountain.',
    'Nobody talks about the seals tonight. Somewhere behind the crowd, someone is winding a music box.',
    'Grandpa: "You went a long way, and you came back. That is the part I like best."'],
};
// the keepsakes join the house's furniture, but are never sold
for (const K of HC.keep) if (!decorOf(K.id)) HOME_DECOR.push({ gold: 0, ...K, need: [() => false, 'A keepsake from the Homecoming'] });
const hcState = pr => pr.homecoming || null;
const hcVisited = H => Object.keys(H.towns || {}).length;
// the start: the ending is done, Grandpa writes
// Batch 5 item 7: it waits until Chapter VI is complete as well (the same test as rank.js's 'ch6' line), so Grandpa's
// "it is over" letter no longer lands while Chapter V is saying the fire went into things. A hero already in the Homecoming
// (pr.homecoming set) keeps going as before; storyState first re-checks an old save against the chapters as they are now.
function hcStoryOver(pr) {
  if (!pr || !(pr.story && pr.story.done) || typeof CHAPTERS === 'undefined' || !CHAPTERS.length) return false;
  const S = typeof storyState === 'function' ? storyState(pr) : pr.story, i = CHAPTERS.length - 1;
  return S.ch > i || (S.ch >= i && S.step === -2);
}
function hcTick(game) {
  const pr = game.profile; if (!pr || pr.homecoming || !hcStoryOver(pr) || typeof sendMail !== 'function') return;
  pr.homecoming = { step: 'elders', towns: {}, at: Date.now() };
  sendMail(game, { key: 'homecoming', title: 'A letter from Grandpa', from: 'Grandpa', text: HC.letter });
  game.toast('★ Chapter VII · Homecoming: visit the Elders of the five towns', '#ffd23f');
  game.save();
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hcTick(game); return r; }; }
// 1. the Elders: their new words and a keepsake (the main story's own talk comes first when that Elder is closing a chapter)
const hcStoryFirst = (pr, a) => { const C = storyChapter(pr), st = storyStep(pr); return !!C && ((st && st.id === 'town' && a.storyTown === C.zone) || (giverMatch(a, C) && (storyState(pr).step === -1 || st))); };
{ const base = storyTalk; storyTalk = (game, w, a, ...r) => {
  const pr = game.profile, H = pr && hcState(pr);
  if (!H || H.step !== 'elders' || !a || a.role !== 'story' || a.storyTown == null || H.towns[a.storyTown] != null || hcStoryFirst(pr, a)) return base(game, w, a, ...r);
  const i = a.storyTown, L = HC.elders[i] || HC.elders[0], m = dialogMenu(a.label, L[0], null); m.pages = L.slice(1);
  m.onDone = () => {
    H.towns[i] = dayNo(); const K = HC.keep[i], B = homeBits(pr); B.stock[K.id] = (B.stock[K.id] || 0) + 1;
    game.toast(`A keepsake: the ${K.name}. Place it at home (Decorate > PLACE)`, '#ffd27a');
    if (hcVisited(H) >= OUTPOSTS.length) { H.step = 'porch'; game.toast('★ Homecoming: go home. Grandpa is waiting on the porch', '#ffd23f'); }
    else game.toast(`★ Homecoming: ${hcVisited(H)} of ${OUTPOSTS.length} Elders visited`, '#ffd23f');
    game.save();
  };
  game.openMenu(m); return true;
}; }
// 2. the porch: Grandpa is home whatever the day, and has something to say
{ const base = homeCompany; homeCompany = (game, w, party, ...r) => {
  const out = base(game, w, party, ...r), H = game.profile && hcState(game.profile);
  if (H && H.step === 'porch' && !w.actors.some(a => a.role === 'grandpa') && D.npcs[GRANDPA.npc]) {
    const a = baseActor('npc', 2, 7 * T + 8, 10 * T + 8);
    Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, home: { x: a.x, y: a.y }, ai: { t: 0, still: true } }); w.actors.push(a);
  }
  return out;
}; }
{ const base = grandpaVisit; grandpaVisit = (game, ...r) => {
  const pr = game.profile, H = pr && hcState(pr); if (!H || H.step !== 'porch') return base(game, ...r);
  const m = dialogMenu('Grandpa', HC.porch[0], null); m.pages = HC.porch.slice(1);
  m.onDone = () => { H.step = 'festival'; pr.grandpa = pr.grandpa || true; game.toast('★ Homecoming: the festival at the Hearthvale fountain', '#ffd23f'); game.save(); };
  game.openMenu(m);
}; }
// 3. the festival: walk up to the fountain and the night begins
{ const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r), pr = game.profile, H = pr && hcState(pr);
  if (H && H.step === 'festival' && !game.menu && w && w.overworld && !w.interior && typeof ALTAR_W === 'object' && Math.hypot(w.player.x - ALTAR_W.x, w.player.y - ALTAR_W.y) < HC.near) game.openMenu(homewardMenu());
  return out;
}; }
function homewardMenu() { return { type: 'homeward', t: 0, page: 0, shownAt: 1600, fw: [], nextFw: 1800, sky: [], nextSky: 300 }; }
function updateHomeward(game, m, dt) {
  m.t += dt; const pr = game.profile, H = hcState(pr), last = HC.festival.length;
  if (m.t > m.nextFw && m.page <= last) { m.nextFw = m.t + 1100 + Math.random() * 900; hwBurst(m); }
  for (const f of m.fw) f.t += dt; m.fw = m.fw.filter(f => f.t < f.life);
  if (m.t > m.nextSky) { m.nextSky = m.t + 500 + Math.random() * 700; m.sky.push({ x: 30 + Math.random() * (VW - 60), y: VH - 40 - Math.random() * 60, v: 0.008 + Math.random() * 0.006, t: 0, c: Math.floor(Math.random() * 3) }); }
  for (const L of m.sky) { L.t += dt; L.y -= dt * L.v; } m.sky = m.sky.filter(L => L.y > -10);
  if (m.t < m.shownAt + 900) return;   // (each page stays a moment before it can be turned)
  const k = navInput(); if (!(k.ok || k.back || clicked(0, 0, VW, VH))) return;
  m.page++; m.shownAt = m.t;
  if (m.page > last) {
    game.closeMenu();
    if (H && H.step !== 'done') { H.step = 'done'; H.doneAt = Date.now(); const B = homeBits(pr); B.stock.khome = (B.stock.khome || 0) + 1;
      game.toast('★ Chapter VII · Homecoming complete. A keepsake: the Homeward Lantern', '#ffd23f'); game.save(); }
  }
}
// a small, soft firework: a ring of sparks that spreads and fades
function hwBurst(m) {
  const cols = ['#ffd27a', '#ffb3c8', '#a8d8ff', '#c8f0b0', '#e8d0ff'], col = cols[Math.floor(Math.random() * cols.length)];
  const x = 60 + Math.random() * (VW - 120), y = 26 + Math.random() * 70, n = 16, sp = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.2; sp.push({ a, v: 0.85 + Math.random() * 0.3 }); }
  m.fw.push({ x, y, col, sp, t: 0, life: 1500, r: 16 + Math.random() * 8 });
}
function drawHomeward(game, m, now) {
  const k = Math.min(1, m.t / 1400), last = HC.festival.length;
  ctx.save();
  ctx.fillStyle = `rgba(10,12,34,${0.58 * k})`; ctx.fillRect(0, 0, VW, VH);   // (night falls over the town)
  for (const f of m.fw) {
    const p = f.t / f.life, rr = f.r * (1 - Math.pow(1 - p, 2)), fall = p * p * 6;
    ctx.globalAlpha = Math.max(0, 1 - p) * 0.85; ctx.fillStyle = f.col;
    for (const s of f.sp) ctx.fillRect(f.x + Math.cos(s.a) * rr * s.v - 0.7, f.y + Math.sin(s.a) * rr * s.v + fall - 0.7, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  hwSky(m, k);
  if (k >= 1) {
    const a = Math.min(1, (m.t - m.shownAt) / 600);
    ctx.globalAlpha = a;
    if (m.page < last) {
      const s = HC.festival[m.page], bw = Math.min(VW - 40, textW(s, 8) + 30), bx = (VW - bw) / 2, by = VH - 62;
      ctx.fillStyle = 'rgba(20,14,10,0.78)'; rrect(ctx, bx, by, bw, 26, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 25, 6); ctx.stroke();
      text(s, VW / 2, by + 13, '#fff4d8', fitSize(s, bw - 20, 8, 7));
    } else {
      ctx.fillStyle = 'rgba(20,14,10,0.72)'; rrect(ctx, VW / 2 - 150, VH / 2 - 34, 300, 68, 8); ctx.fill();
      headText('HOMEWARD', VW / 2, VH / 2 - 14, '#ffe9a8', 16);
      text('Thank you for playing, hunter.', VW / 2, VH / 2 + 6, '#fff4d8', 8);
      text('The roads stay open: rest when you like, wander when you want.', VW / 2, VH / 2 + 19, '#e8dcc0', 7);
    }
    if (m.t - m.shownAt > 900) text('Enter / click', VW / 2, m.page < last ? VH - 70 : VH / 2 + 44, 'rgba(255,233,168,0.75)', 7);
  }
  ctx.restore();
}
// sky lanterns rising slowly over the town during the festival (straight up: no swaying)
function hwSky(m, k) {
  const cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  for (const L of m.sky) {
    const a = k * Math.min(1, L.t / 800) * Math.min(1, (L.y + 10) / 80);
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#ffc878'; ctx.beginPath(); ctx.arc(L.x, L.y + 3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.fillStyle = cols[L.c]; rrect(ctx, L.x - 2.5, L.y, 5, 6, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(L.x - 1, L.y + 4, 2, 1.5);
  }
  ctx.globalAlpha = 1;
}
// THE TOWNS' LANTERNS: a string of paper lanterns over the Elder's square in each town you have visited
{ const dw = drawWorld; drawWorld = (world, cam, bg, now) => {
  const r = dw(world, cam, bg, now), G = window.GAME, H = G && G.profile && hcState(G.profile); cam = (world && world.cam) || cam;
  if (!H || !world || !world.overworld || world.interior || G.world !== world || !cam) return r;
  const Z = world.zoom || ZOOM;
  for (const i of Object.keys(H.towns || {})) {
    const E = elderSpot(+i); if (!E) continue;
    const sx = (E.x - cam.x) * Z, sy = (E.y - cam.y) * Z; if (sx < -120 || sx > VW + 120 || sy < -120 || sy > VH + 120) continue;
    resetView(); ctx.save(); ctx.translate(sx, sy - 84 * Z); ctx.scale(Z, Z); hcGarland(now); ctx.restore();
  }
  return r;
}; }
function hcGarland(now) {
  const w = 120, n = 7, cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  ctx.fillStyle = 'rgba(70,46,26,0.95)'; ctx.fillRect(-w / 2 - 2, -4, 3, 86); ctx.fillRect(w / 2 - 1, -4, 3, 86);   // (two thin posts)
  ctx.strokeStyle = 'rgba(60,40,24,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, 16, w / 2, 0); ctx.stroke();
  for (let i = 1; i < n; i++) {
    const t = i / n, x = -w / 2 + w * t, y = 16 * 2 * t * (1 - t) + 1;
    ctx.fillStyle = 'rgba(255,200,120,0.14)'; ctx.beginPath(); ctx.arc(x, y + 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[i % cols.length]; rrect(ctx, x - 3.5, y + 1, 7, 9, 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,50,20,0.9)'; ctx.fillRect(x - 2.5, y, 5, 1.2); ctx.fillRect(x - 2.5, y + 9.4, 5, 1.2);
  }
}
// THE TRACKER: a line under the story's, with a soft pointer toward the next Elder, home, or the fountain
function hcTarget(game) {
  const pr = game.profile, H = hcState(pr), w = game.world; if (!H || !w || !w.player) return null;
  if (H.step === 'elders') { let best = null, bd = 1e9; for (const O of OUTPOSTS) { if (H.towns[O.i] != null) continue; const E = elderSpot(O.i); if (!E) continue; const d = Math.hypot(E.x - w.player.x, E.y - w.player.y); if (d < bd) { bd = d; best = E; } } return best; }
  if (H.step === 'porch') return { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY };
  if (H.step === 'festival') return typeof ALTAR_W === 'object' ? ALTAR_W : null;
  return null;
}
{ const base = drawDailyTracker; drawDailyTracker = (game, y, ...r) => {
  const pr = game.profile, H = pr && hcState(pr), w = game.world;
  if (H && H.step !== 'done' && w && w.overworld) {
    const line = H.step === 'elders' ? `Visit the five Elders ${hcVisited(H)}/${OUTPOSTS.length}` : H.step === 'porch' ? 'Go home: Grandpa is on the porch' : 'The festival at the fountain';
    text('⌂ Chapter VII · Homecoming', VW - 8, y, '#ffc9a8', 7.5, 'right'); text(line, VW - 8, y + 10, '#fff4d8', 7, 'right');
    const tgt = !w.interior && hcTarget(game); if (tgt && w.cam) drawGoalPointer(w, tgt, performance.now(), HC.col, HC.edge, false, 1);
    y += 22;
  }
  return base(game, y, ...r);
}; }
