'use strict';
// THE LOADING SCREEN (2026-11-27, the user: "loading screen should be changed: background black and yellow text with a yellow
// line; the loading screen is boring"; then "rows of 5 card backs, each row going slowly, rows next to each other the opposite
// way, random", "globe too close to base", "shows random cards in the globe; if you click it you can see the information of the
// card while the game is loading"; BUILD IT to the mock-up). Plain page elements over the canvas, made before the game's own
// code arrives (index.html loads this ahead of js/boot.js), gone when the game removes its #load message (main.js).
//   BACKGROUND  violet-navy with a faint hex pattern; rows of card backs (five across) drifting slowly, the rows next to each
//               other going opposite ways, each at its own slightly random speed and starting place; a dark centre for reading.
//   CENTRE      ZENONIA / CARD HUNTERS; the painted globe (assets/rank_globe.png) high over the painted crystal base
//               (assets/rank_pedestal.png) with a beam between them; both fade in from faint as the game loads.
//   CARDS       (same day, the user picked a mix of "A + B" for the idle time; the card in the planet went) every 2.6 s one card
//               back near the sides flips over to a real card (assets/loadcards: pictures and details made in advance by
//               tools/test/make_loadcards.js), stays about 4 s, flips back; a tap on a face-up card opens its details. A
//               face-up card that drifts toward the middle fades, so the title and bar stay clear.
//   PLANET      a tiny car drives slowly round the planet's rim, smoke puffs from the cottage chimney, the pond glints now and
//               then; a tap on the planet gives it one gentle spin. The beam reaches the crystal (narrower than before).
//   ENERGY BALL (same day, the user: "don't use the lines, use the character doing a big energy ball", "he's flying above it and
//               shooting it", then a stronger impact, a bigger ball, not "a germ" or a swirl; BUILD IT to the mock-up) in place of
//               the circuit bar. The hero (their own look, saved by js/loadhero.js; the default hero in assets/loadhero) flies
//               high above the planet facing down, bobbing gently, a hologram like the planet. They gather a ball of light over
//               their head for 4 s while motes drift in from all round (pixel energy: a white, shimmering ball with a pale-blue
//               rim, a soft halo and flickering rays), then bow forward and throw it down. The planet flashes, shakes a little,
//               two pixel shockwave rings, ten light streaks and planet-coloured bits fly out, it shrinks away and rebuilds,
//               and the loop starts again (about 6.5 s), for as long as the game loads.
//   PROGRESS    the game's own #load message under the base ("Loading… 42%", then "Building the world…"), then a calm tip that
//               changes every 4 s. The planet and beam fade in from faint as the percent rises.
(function loadScreen() {
  if (document.getElementById('ls')) return;
  // CROSSING WORLDS (2026-12-08, the user: "crossing needs its own loading to show the player whats happening"): an invasion
  // crossing reloads the page (invasion.js invCross: ?inv=1; the way home: ?invback=1), and invasion.js leaves a note in
  // sessionStorage (zch_cross: d 'in' with the host's name and level, or d 'home' with the hunt's result). With a fresh note
  // that matches the address, this screen says so: CROSSING WORLDS or RETURNING HOME in the invasion red, whose world it is (or how
  // the hunt went), and the steps in place of the tips (Opening the way, Loading, Building Mira's world, Arriving), the one under
  // way lit. Everything else is the usual loading screen.
  const CROSS = (() => {
    try {
      const q = new URLSearchParams(location.search), c = JSON.parse(sessionStorage.getItem('zch_cross') || 'null');
      sessionStorage.removeItem('zch_cross');
      if (!c || !(Date.now() - c.at < 120000)) return null;
      if (c.v && ((c.d === 'in' && q.get('visit') === '1') || (c.d === 'home' && q.get('visback') === '1'))) return c;
      if ((c.d === 'in' && q.get('inv') === '1') || (c.d === 'home' && q.get('invback') === '1')) return c;
    } catch (e) {}
    return null;
  })();
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const crossWho = CROSS ? String(CROSS.name || 'a hunter').slice(0, 24) : '';
  const crossSub = !CROSS ? '' : CROSS.d === 'in' ? `INTO ${crossWho.toUpperCase()}'S WORLD${CROSS.lv ? ' · LV ' + (+CROSS.lv || '?') : ''}`
    : CROSS.v ? String(CROSS.why || 'WELCOME BACK').slice(0, 60).toUpperCase()
    : CROSS.won ? `YOU WON${CROSS.why ? ' · ' + String(CROSS.why).slice(0, 40).toUpperCase() : ''}`
    : CROSS.none ? (CROSS.why ? String(CROSS.why).slice(0, 48).toUpperCase() : 'NOTHING WON OR LOST')
    : `THE HUNT IS OVER${CROSS.why ? ' · ' + String(CROSS.why).slice(0, 40).toUpperCase() : ''}`;
  const crossSteps = !CROSS ? null : CROSS.d === 'in' ? ['Opening the way', 'Loading', `Building ${crossWho}'s world`, 'Arriving']
    : [CROSS.v ? 'Saying goodbye' : 'Leaving the hunt', 'Loading', 'Building your world', 'Arriving home'];
  const css = `
  #ls { position: fixed; inset: 0; z-index: 50; overflow: hidden; font-family: 'Fredoka', Tahoma, Verdana, sans-serif; transition: opacity 0.45s;
    background: radial-gradient(ellipse at 50% 42%, #241d44 0%, #120e26 55%, #06050c 100%); }
  #ls-cards { position: absolute; inset: 0; }
  #ls-cards img.bk { opacity: 0.24; }
  #ls-cards .flip { perspective: 600px; position: relative; }
  #ls-cards .flip img { backface-visibility: hidden; transition: transform 0.7s; }
  #ls-cards .flip .face { position: absolute; left: 0; top: 0; transform: rotateY(180deg); cursor: pointer; box-shadow: 0 0 0 2px #e2be72, 0 6px 14px rgba(0,0,0,0.7); transition: transform 0.7s, opacity 0.4s; }
  #ls-cards .flip.on .bk { transform: rotateY(180deg); }
  #ls-cards .flip.on .face { transform: rotateY(360deg); }
  #ls-cards .flip.on { z-index: 3; }
  #ls, #ls * { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; outline: none; }
  #ls img { -webkit-user-drag: none; }
  #ls-planet { position: absolute; left: 8%; top: 3%; width: 84%; aspect-ratio: 320 / 310; transform-origin: 50% 49.7%; will-change: transform; cursor: pointer; pointer-events: auto; touch-action: manipulation; }
  #ls-life { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; image-rendering: pixelated; transform-origin: 50% 49.7%; will-change: transform, opacity; }
  #ls-cards .row { position: absolute; left: 0; display: flex; will-change: transform; }
  #ls-cards img { border-radius: 6px; box-shadow: 0 4px 10px rgba(0,0,0,0.6); }
  #ls-veil, #ls-hex, #ls-mid { pointer-events: none; }
  #ls-pop { pointer-events: auto; }
  #ls-veil { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, rgba(10,8,24,0.78) 0%, rgba(10,8,24,0.4) 45%, rgba(6,5,12,0.62) 100%); }
  #ls-hex { position: absolute; inset: 0; opacity: 0.07; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='42' height='72' viewBox='0 0 42 72'%3E%3Cpath d='M21 0 L42 12 L42 36 L21 48 L0 36 L0 12 Z M21 48 L21 72' fill='none' stroke='%23b8a8ff' stroke-width='1'/%3E%3C/svg%3E"); }
  #ls-mid { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  #ls-title { font-size: clamp(26px, 6vmin, 46px); font-weight: 700; letter-spacing: 3px; color: #ffd27a; text-shadow: 0 2px 0 #5a3a0a, 0 3px 6px rgba(0,0,0,0.7); }
  #ls-sub { font-size: clamp(14px, 2vmin, 17px); font-weight: 600; letter-spacing: 6px; color: #e8dcff; margin-top: 2px; }
  #ls-art { position: relative; width: var(--a); height: calc(var(--a) * 1.36); margin: calc(var(--a) * 1.3) 0 0.6vmin; --a: clamp(150px, 26vmin, 260px); }
  #ls-globe { position: absolute; left: 0; top: 0; width: 100%; height: 100%; opacity: 0.25; transform-origin: 50% 49.7%; will-change: transform, opacity; pointer-events: none; }
  #ls-beam { position: absolute; left: 50%; top: 44%; width: 52%; height: 25%; transform: translateX(-50%); clip-path: polygon(0 0, 100% 0, 51.5% 100%, 48.5% 100%);
    background: linear-gradient(to top, rgba(150,220,255,0.5), rgba(130,210,255,0.32) 20%, rgba(130,210,255,0)); opacity: 0.25; transition: opacity 0.4s; pointer-events: none; }
  #ls-base { position: absolute; left: 50%; bottom: 0; width: 55%; transform: translateX(-50%); filter: brightness(0.85) saturate(0.85); }
  #ls-hero { position: absolute; left: 50%; top: -38%; width: 30%; margin-left: -15%; image-rendering: pixelated; pointer-events: none; opacity: 0.9; filter: drop-shadow(0 0 4px rgba(150,215,255,0.45)); will-change: transform; }
  #ls-orb { position: absolute; left: 50%; top: 0; transform: translate(-50%, -50%); pointer-events: none; image-rendering: pixelated; }
  #ls-motes { position: absolute; inset: 0; pointer-events: none; }
  #ls #load { position: static; margin-top: 14px; font: 600 16px 'Fredoka', Tahoma, sans-serif; color: #ffffff; text-align: center; min-height: 20px; }
  #ls-tip { margin-top: 12px; font-size: 15px; color: #f0ecff; min-height: 20px; padding: 4px 14px; border-radius: 8px; background: rgba(8,6,16,0.6); max-width: 86vw; text-align: center; transition: opacity 0.5s; }
  #ls-pop { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; background: rgba(6,5,12,0.62); z-index: 2; }
  #ls-pop .box { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; align-items: center; padding: 18px 22px; border-radius: 12px; background: linear-gradient(#221c38, #0d0a18);
    border: 1.5px solid #e2be72; box-shadow: 0 10px 30px rgba(0,0,0,0.6); max-width: min(560px, 90vw); }
  #ls-pop img { width: 150px; height: 227px; border-radius: 8px; }
  #ls-pop .txt { max-width: 330px; }
  #ls-pop .name { font-size: 20px; font-weight: 700; color: #ffd27a; }
  #ls-pop .meta { font-size: 15px; color: #ffffff; margin: 4px 0 10px; }
  #ls-pop .spell { font-size: 16px; font-weight: 600; color: #bfe8ff; }
  #ls-pop .desc { font-size: 15px; color: #f0ecff; line-height: 1.45; margin-top: 4px; }
  #ls-pop .close { margin-top: 12px; font-size: 14px; color: #e0dcf4; }
  /* (2026-11-28, the user: "a loading issue in mobile its misplaced") a phone held sideways is only ~300-412 px tall, but the
     one centred column needs ~530 px, so the pedestal, planet and text piled up. On short landscape screens the art goes on
     the left and the words on the right, the art sized from the height actually visible (svh: after a browser's bar). */
  /* (2026-11-30, the user: the planet sat in the bottom-left corner and the hero at the top-left) the one centred column again,
     as on a computer (title, the hero flying over the planet, the base, then the words), made to fit: smaller title and words,
     tighter gaps, the art sized from what the text leaves of the visible height. */
  @media (orientation: landscape) and (max-height: 520px) {
    #ls-title { font-size: clamp(22px, 8vh, 34px); line-height: 1.1; letter-spacing: 2px; }
    #ls-sub { font-size: clamp(11px, 3.4vh, 14px); letter-spacing: 5px; margin-top: 0; }
    #ls-art { --a: clamp(60px, calc((100vh - 122px) / 2.61), 170px); margin: calc(var(--a) * 1.25) 0 0; }
    @supports (height: 100svh) { #ls-art { --a: clamp(60px, calc((100svh - 122px) / 2.61), 170px); } }
    #ls #load { margin-top: 3px; font-size: 14px; min-height: 18px; }
    #ls-tip { margin-top: 4px; font-size: 13px; min-height: 18px; padding: 2px 12px; }
  }`;
  // (crossing: the title in the invasion red, a faint red glow behind the middle, the sub line smaller so a long name fits, the steps)
  const cssCross = `
  #ls-red { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(ellipse at 50% 45%, rgba(150,20,24,0.32) 0%, rgba(90,12,20,0.16) 40%, rgba(0,0,0,0) 75%); }
  #ls.cross #ls-title { color: #ff8a7a; text-shadow: 0 2px 0 #5a0c14, 0 3px 8px rgba(0,0,0,0.75); }
  #ls.cross #ls-sub { color: #ffe0d8; letter-spacing: 3px; max-width: 92vw; text-align: center; }
  #ls.cross #ls-tip { color: #c9b8b4; }
  #ls-tip .st { white-space: nowrap; }
  #ls-tip .st.on { color: #ffd27a; font-weight: 700; }
  #ls-tip .st.done { color: #ffb0a0; }
  #ls-tip .dot { color: #7a5a58; margin: 0 6px; }`;
  // (a friendly visit, visit.js: the same screen in sky blue instead of the invasion's red)
  const cssVisit = `
  #ls-red { background: radial-gradient(ellipse at 50% 45%, rgba(60,130,190,0.30) 0%, rgba(30,70,120,0.16) 40%, rgba(0,0,0,0) 75%); }
  #ls.cross #ls-title { color: #a8e0ff; text-shadow: 0 2px 0 #123a5a, 0 3px 8px rgba(0,0,0,0.75); }
  #ls.cross #ls-sub { color: #e4f4ff; }
  #ls.cross #ls-tip { color: #b4c4d0; }
  #ls-tip .st.done { color: #a8d8f0; }
  #ls-tip .dot { color: #587088; }`;
  const st = document.createElement('style'); st.textContent = css + (CROSS ? cssCross + (CROSS.v ? cssVisit : '') : ''); document.head.appendChild(st);
  try { new FontFace('Fredoka', 'url(assets/fonts/Fredoka.ttf)', { weight: '300 700' }).load().then(f => document.fonts.add(f)).catch(() => {}); } catch (e) {}
  const ls = document.createElement('div'); ls.id = 'ls';
  if (CROSS) ls.className = 'cross';
  ls.innerHTML = `<div id="ls-cards"></div><div id="ls-veil"></div><div id="ls-hex"></div><canvas id="ls-motes"></canvas>
    ${CROSS ? '<div id="ls-red"></div>' : ''}<div id="ls-mid"><div id="ls-title">${CROSS ? (CROSS.v && CROSS.d === 'in' ? 'VISITING' : CROSS.d === 'in' ? 'CROSSING WORLDS' : 'RETURNING HOME') : 'ZENONIA'}</div><div id="ls-sub">${CROSS ? esc(crossSub) : 'CARD HUNTERS'}</div>
      <div id="ls-art"><div id="ls-planet"><img id="ls-globe" src="assets/rank_globe.png" alt="" draggable="false"><canvas id="ls-life" width="320" height="310"></canvas></div><div id="ls-beam"></div><img id="ls-base" src="assets/rank_pedestal.png" alt=""><img id="ls-hero" alt=""><canvas id="ls-orb"></canvas></div>
      <div id="ls-status"></div><div id="ls-tip"></div></div>
    <div id="ls-pop"><div class="box"><img id="ls-popImg" alt=""><div class="txt"><div class="name" id="ls-popName"></div><div class="meta" id="ls-popMeta"></div>
      <div class="spell" id="ls-popSpell"></div><div class="desc" id="ls-popDesc"></div><div class="close">tap anywhere to close</div></div></div></div>`;
  const mount = () => {
    document.body.appendChild(ls);
    const load = document.getElementById('load'); if (load) ls.querySelector('#ls-status').appendChild(load);
    start();
  };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  function start() {
    const $ = id => document.getElementById(id);
    // the planet as part of the projection (the ranking screen's "Medium" hologram, rank.js rgHolo): its colours pulled toward
    // the beam's pale blue, a cool light from above, fine scanlines, a little see-through
    { const gi = $('ls-globe'), holo = () => { if (gi.dataset.holo) return; gi.dataset.holo = '1'; const k = 0.65;
        try { const c = document.createElement('canvas'); c.width = gi.naturalWidth; c.height = gi.naturalHeight; const g = c.getContext('2d');
          g.filter = `saturate(${1 - 0.65 * k}) brightness(${1 + 0.12 * k})`; g.drawImage(gi, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-atop';
          g.fillStyle = `rgba(120,200,255,${0.42 * k})`; g.fillRect(0, 0, c.width, c.height);
          const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, `rgba(220,245,255,${0.18 * k})`); lg.addColorStop(1, `rgba(40,90,200,${0.25 * k})`); g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
          g.fillStyle = `rgba(10,20,50,${0.28 * k})`; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1.5);
          c.toBlob(b => { if (b) gi.src = URL.createObjectURL(b); }); } catch (e) {} };
      if (gi.complete && gi.naturalWidth) holo(); else gi.addEventListener('load', holo, { once: true }); }
    // the drifting rows of card backs
    // (same day, the user: "the background cards sliding has an end, I want it to slide on and on": the rows were made for the
    // window as it was when the screen appeared, so a window that grew afterwards outran them and left a gap. Now each row is long
    // enough for the widest the screen could be, and the rows are made again the moment the window's size changes, checked
    // every frame, keeping each row's place in its loop.)
    const rows = []; let builtW = 0, builtH = 0;
    // (2026-11-29, smoother start-up) each row drifts as a browser animation of its transform, run by the compositor: the same
    // steady speed and loop as before (off grows by dir x speed px a second, wrapping at the row's span), but it keeps moving while
    // the game's start-up work holds the page (the rows stood still through every long task). rowOff reads where a row is now.
    const rowRun = R => {
      const A = `translateX(${-R.cw}px)`, B = `translateX(${-R.cw - R.span}px)`, dur = R.span / R.speed * 1000;
      try {
        R.anim = R.el.animate(R.dir > 0 ? [{ transform: A }, { transform: B }] : [{ transform: B }, { transform: A }], { duration: dur, iterations: Infinity, easing: 'linear' });
        R.anim.currentTime = (R.dir > 0 ? R.off / R.span : 1 - R.off / R.span) * dur;
      } catch (e) { R.anim = null; }
    };
    const rowOff = R => {
      if (!R.anim) return R.off;
      const dur = R.span / R.speed * 1000, k = ((+R.anim.currentTime || 0) % dur) / dur;
      return (R.dir > 0 ? k : 1 - k) * R.span % R.span;
    };
    const build = () => {
      const box = $('ls-cards'), keep = rows.map(R => rowOff(R) / R.span); box.innerHTML = ''; rows.length = 0; builtW = innerWidth; builtH = innerHeight;
      const widest = Math.max(innerWidth, (screen && screen.width) || 0, (screen && screen.height) || 0, 1280) * 1.25;
      const GAP = 28, CARD = Math.max(60, Math.round(innerWidth / 5 - GAP)), CW = CARD + GAP, RH = Math.round(CARD * 1.4 + 24), n = Math.ceil(widest / CW) + 3;
      for (let r = 0, y = -40; y < innerHeight + 40; r++, y += RH) {
        const row = document.createElement('div'); row.className = 'row'; row.style.top = y + 'px'; row.style.gap = GAP + 'px';
        for (let i = 0; i < n * 2; i++) { const im = document.createElement('img'); im.className = 'bk'; im.src = 'assets/card_back.png'; im.alt = ''; im.style.width = CARD + 'px'; im.style.height = Math.round(CARD * 1.4) + 'px'; row.appendChild(im); }
        const R = { el: row, dir: r % 2 ? 1 : -1, speed: 9 + Math.random() * 7, off: keep[r] != null ? keep[r] * n * CW : Math.random() * CW, span: n * CW, cw: CW };
        box.appendChild(row); rows.push(R); rowRun(R);
      }
    };
    build();
    // the tips
    const tips = ['Press K in the hub to see the online ranking', 'Grandpa visits your home every other day', 'Level cards arrive by letter: check your mailbox (M)',
      'Rest at a campfire and the music softens', 'Every monster can drop its card', 'Sleep in your bed to wake up Well Rested', 'Your Layer is ready when its crest shines: press V'];
    let tipI = Math.floor(Math.random() * tips.length); if (!CROSS) $('ls-tip').textContent = tips[tipI];
    const tipT = CROSS ? 0 : setInterval(() => { const t = $('ls-tip'); if (!t) return; t.style.opacity = 0; setTimeout(() => { tipI = (tipI + 1) % tips.length; t.textContent = tips[tipI]; t.style.opacity = 1; }, 500); }, 4000);
    // the cards: a card back near the sides flips over to a real card for a while; a tap on it shows its details
    let cards = [];
    const LS_CARD_AR = 266 / 402;   // a loading card picture's width / height (tools/test/make_loadcards.js cuts them to the card)
    const pop = $('ls-pop');
    fetch('assets/loadcards/cards.json', { cache: 'no-store' }).then(r => r.json()).then(j => { cards = j || []; }).catch(() => {});
    const openCard = C => { $('ls-popImg').src = 'assets/loadcards/' + C.img; $('ls-popName').textContent = C.name;
      $('ls-popMeta').textContent = `Rank ${C.rank}${C.el ? ' · ' + C.el : ''}`; $('ls-popSpell').textContent = C.spell || ''; $('ls-popDesc').textContent = C.desc || ''; pop.style.display = 'flex'; };
    pop.onclick = () => { pop.style.display = 'none'; };
    const flipOne = () => {
      if (!cards.length || pop.style.display === 'flex') return;
      const ims = [...document.querySelectorAll('#ls-cards .row > img.bk')].filter(im => { const r = im.getBoundingClientRect();
        return r.left > 10 && r.right < innerWidth - 10 && r.top > 10 && r.bottom < innerHeight - 10 && (r.right < innerWidth * 0.32 || r.left > innerWidth * 0.68); });
      const im = ims[Math.floor(Math.random() * ims.length)]; if (!im) return;
      const C = cards[Math.floor(Math.random() * cards.length)], wrap = document.createElement('div'); wrap.className = 'flip'; wrap.style.width = im.style.width; wrap.style.height = im.style.height;
      im.replaceWith(wrap); wrap.appendChild(im);
      const face = document.createElement('img'); face.className = 'face'; face.alt = C.name; face.src = 'assets/loadcards/' + C.img;
      // (2026-12-22, the user: the cards "dont fit the frame, both sides you can see background": the pictures are now cut to the card
      // itself, 266 x 402, a little narrower than a card back, so the face keeps its own shape and sits centred on the back it flips from)
      const bh = parseFloat(im.style.height), fw = Math.round(bh * LS_CARD_AR); face.style.height = bh + 'px'; face.style.width = fw + 'px'; face.style.left = Math.round((parseFloat(im.style.width) - fw) / 2) + 'px'; wrap.appendChild(face);
      face.onclick = e => { e.stopPropagation(); openCard(C); };
      requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('on')));
      setTimeout(() => { wrap.classList.remove('on'); setTimeout(() => { if (wrap.isConnected) wrap.replaceWith(im); }, 800); }, 4200);
    };
    const cardT = setInterval(flipOne, 2600); setTimeout(flipOne, 900);
    // the little planet's life, on a small canvas over the planet picture (in its own pixels, 320 x 310)
    const life = $('ls-life'), lg = life.getContext('2d'), C0 = [160, 154], RR = 126, puffs = [], glints = [];
    // (2026-11-30, the user on the phone: "when clicking the globe it has a blue box when it spins and some lag") the tap-spin is a
    // browser animation of the planet's holder (#ls-planet: the picture and its life canvas), turned by the compositor, so it stays
    // smooth while the game's start-up work holds the page; a second tap mid-spin carries on from where the planet is. The blue box
    // was the phone's tap highlight (and a long press's selection) on the picture: off for the whole loading screen (CSS above).
    { const pl = $('ls-planet'); let spinA = null;
      pl.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        let a0 = 0;
        try { const m = getComputedStyle(pl).transform; if (m && m !== 'none') { const v = m.match(/-?[\d.e]+/g).map(Number); a0 = (Math.atan2(v[1], v[0]) * 180 / Math.PI + 360) % 360; } } catch (er) {}
        const end = 360 - a0 < 240 ? 720 : 360, dur = 1200 * (end - a0) / 360;
        try { if (spinA) spinA.cancel();
          spinA = pl.animate([{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${end}deg)` }], { duration: dur, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' });
          const me = spinA; me.onfinish = () => { if (spinA === me) spinA = null; };
        } catch (er) {}
      }); }
    const car = (x, y, a) => { lg.save(); lg.translate(Math.round(x), Math.round(y)); lg.rotate(a); lg.scale(1.7, 1.7);
      lg.fillStyle = '#2a1a10'; lg.fillRect(-7, -7, 14, 6); lg.fillStyle = '#e8a040'; lg.fillRect(-6, -6, 12, 4); lg.fillStyle = '#ffe0a0'; lg.fillRect(-3, -10, 7, 4); lg.fillStyle = '#8fd0ff'; lg.fillRect(-2, -9, 5, 2);
      lg.fillStyle = '#1a1208'; lg.fillRect(-5, -2, 3, 3); lg.fillRect(2, -2, 3, 3); lg.restore(); };
    const drawLife = (now, dt) => {
      lg.clearRect(0, 0, 320, 310);
      const a = now / 9000 * Math.PI * 2; car(C0[0] + Math.cos(a) * RR, C0[1] + Math.sin(a) * RR, a + Math.PI / 2);
      if (Math.random() < dt * 1.6) puffs.push({ x: 174, y: 8, t: 0, r: 2 + Math.random() * 2 });
      for (const p of puffs) { p.t += dt; p.y -= dt * 9; p.x += dt * 3; }
      while (puffs.length && puffs[0].t > 2.6) puffs.shift();
      for (const p of puffs) { lg.fillStyle = `rgba(230,240,255,${0.55 * (1 - p.t / 2.6)})`; const z = Math.round(p.r + p.t * 2); lg.fillRect(Math.round(p.x - z / 2), Math.round(p.y - z / 2), z, z); }
      if (Math.random() < dt * 0.9) glints.push({ x: 192 + Math.random() * 28, y: 106 + Math.random() * 12, t: 0 });
      for (const g of glints) g.t += dt;
      while (glints.length && glints[0].t > 0.6) glints.shift();
      for (const g of glints) { const k = Math.sin(g.t / 0.6 * Math.PI); lg.fillStyle = `rgba(255,255,255,${0.9 * k})`; lg.fillRect(Math.round(g.x) - 1, Math.round(g.y), 3, 1); lg.fillRect(Math.round(g.x), Math.round(g.y) - 1, 1, 3); }
    };
    // THE ENERGY BALL: the hero's pictures (theirs from js/loadhero.js, else the default), made into holograms like the planet
    // (2026-11-28: each save slot keeps its own loading-screen hero; slot 1 keeps the old key, loadhero.js)
    const heroSrc = (() => { try { const v = JSON.parse(localStorage.getItem((sl => sl >= 2 && sl <= 3 && sl === Math.floor(sl) ? 'zch_ls_hero_s' + sl : 'zch_ls_hero')(+localStorage.getItem('zch_slot'))) || 'null'); if (Array.isArray(v) && v.length >= 3) return v; } catch (e) {} return [0, 1, 2].map(i => `assets/loadhero/${i}.png`); })();
    const heroPics = [];
    heroSrc.forEach((src, i) => { const im = new Image(); im.onload = () => { try { const k = 0.65, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d');
      g.filter = `saturate(${1 - 0.65 * k}) brightness(${1 + 0.12 * k})`; g.drawImage(im, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-atop';
      g.fillStyle = `rgba(120,200,255,${0.42 * k})`; g.fillRect(0, 0, c.width, c.height); g.fillStyle = `rgba(10,20,50,${0.28 * k})`; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1.5);
      c.toBlob(b => { heroPics[i] = b ? URL.createObjectURL(b) : src; }); } catch (e) { heroPics[i] = src; } }; im.src = src; });
    const hero = $('ls-hero'), orb = $('ls-orb'), og = orb.getContext('2d'), art = $('ls-art'), motesC = $('ls-motes'), mg = motesC.getContext('2d');
    const EB = { charge: 4.0, toss: 0.45, burst: 0.5, rebuild: 1.1, rest: 0.4, t0: performance.now(), motes: [], bits: [], burst0: false, heroAt: '' };
    EB.loop = EB.charge + EB.toss + EB.burst + EB.rebuild + EB.rest;
    const cellR = (x, y, k) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
    const drawOrb = (size, now) => {   // a white, shimmering ball of light with a pale-blue rim, a soft halo and flickering rays, in 3 px cells
      const px = Math.max(6, Math.round(size / 3)), n = px + 10; if (orb.width !== n) orb.width = orb.height = n;
      orb.style.width = orb.style.height = (n * 3) + 'px'; og.clearRect(0, 0, n, n); const c = n / 2, R = px / 2, tk = Math.floor(now / 110);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) / R; if (d > 1.45) continue;
        if (d > 1) { const gl = (1.45 - d) / 0.45; if (cellR(x, y, tk) < 0.55 * gl) { og.fillStyle = `rgba(170,225,255,${0.55 * gl})`; og.fillRect(x, y, 1, 1); } continue; }
        const sh = cellR(x, y, tk);
        og.fillStyle = d < 0.62 ? (sh > 0.93 ? '#e8f8ff' : '#ffffff') : d < 0.82 ? (sh > 0.6 ? '#ffffff' : '#e8f8ff') : d < 0.93 ? (sh > 0.55 ? '#d0f0ff' : '#b8e6ff') : (sh > 0.5 ? '#ffffff' : '#c8ecff');
        og.fillRect(x, y, 1, 1);
      }
      for (let i = 0; i < 12; i++) { if (cellR(i, 7, Math.floor(now / 160)) < 0.55) continue; const an = i / 12 * Math.PI * 2 + 0.2, len = 2 + Math.floor(cellR(i, 3, tk) * 4);
        for (let r = R + 1; r < R + 1 + len; r++) { og.fillStyle = `rgba(220,245,255,${0.8 * (1 - (r - R) / (len + 1))})`; og.fillRect(Math.round(c + Math.cos(an) * r), Math.round(c + Math.sin(an) * r), 1, 1); } }
    };
    const energy = (now, dt, f) => {
      const t = ((now - EB.t0) / 1000) % EB.loop, ar = art.getBoundingClientRect(), ok = Math.min(1, ar.width / 200), gx = ar.width / 2, gy = ar.height * 0.03 + ar.width * 0.84 * (310 / 320) * 0.497;
      const bob = Math.sin(now / 900) * 4, home = { x: ar.width / 2, y: -ar.height * 0.62 + bob };
      let size = 12, ox = home.x, oy = home.y, show = true, planetK = 1, burstK = 0;
      if (t < EB.charge) size = 12 + 128 * (t / EB.charge) * (1 + 0.04 * Math.sin(now / 300));
      else if (t < EB.charge + EB.toss) { const e = Math.pow((t - EB.charge) / EB.toss, 2); size = 140 * (1 - 0.3 * e); ox = home.x + (gx - home.x) * e; oy = home.y + (gy - home.y) * e; }
      else if (t < EB.charge + EB.toss + EB.burst) { show = false; burstK = (t - EB.charge - EB.toss) / EB.burst; planetK = 1 - burstK; }
      else if (t < EB.charge + EB.toss + EB.burst + EB.rebuild) { show = false; planetK = (t - EB.charge - EB.toss - EB.burst) / EB.rebuild; }
      else show = false;
      // the hero: one still hands-up frame while gathering (2026-12-03: no more swapping between two poses), bowed forward with a little lunge for the throw
      const throwing = t >= EB.charge && t < EB.charge + EB.toss + EB.burst * 0.6;
      const lunge = t < EB.charge ? 0 : t < EB.charge + EB.toss ? 8 * Math.sin(Math.min(1, (t - EB.charge) / EB.toss) * Math.PI / 2) : t < EB.charge + EB.toss + EB.burst ? 8 * (1 - (t - EB.charge - EB.toss) / EB.burst) : 0;
      const pic = heroPics[throwing ? 2 : 0]; if (pic && EB.heroAt !== pic) { hero.src = pic; EB.heroAt = pic; }
      hero.style.transform = `translateY(${bob + lunge}px)`; hero.style.opacity = String(0.9 * Math.min(1, 0.4 + f));
      orb.style.display = show ? '' : 'none';
      if (show) { drawOrb(size * ok, now); orb.style.left = ox + 'px'; orb.style.top = oy + 'px'; }
      // the planet: a flash and a small shake as it's hit, shrinking away and rebuilding (the tap-spin turns its holder)
      const sc = 0.15 + 0.85 * (burstK > 0 ? planetK : 1 - Math.pow(1 - planetK, 3)), hit = burstK > 0 ? 1 - burstK : 0;
      const sh = burstK > 0 && burstK < 0.4 ? 3 * (1 - burstK / 0.4) : 0, jx = sh ? (Math.random() - 0.5) * 2 * sh : 0, jy = sh ? (Math.random() - 0.5) * 2 * sh : 0;
      const tf = `translate(${jx}px, ${jy}px) scale(${sc})`;
      for (const el of [$('ls-globe'), life]) if (el.style.transform !== tf) el.style.transform = tf;
      $('ls-globe').style.filter = hit ? `brightness(${1 + 2.2 * hit}) saturate(${1 - 0.6 * hit})` : '';
      // the motes, the shockwave rings, the light streaks and the bits, on one canvas over the whole screen
      if (motesC.width !== innerWidth || motesC.height !== innerHeight) { motesC.width = innerWidth; motesC.height = innerHeight; }
      const g = mg, X = ar.left, Y = ar.top, hx = X + home.x, hy = Y + home.y, cx = X + gx, cy = Y + gy; g.clearRect(0, 0, motesC.width, motesC.height);
      if (t < EB.charge && Math.random() < dt * 12) { const a = Math.random() * Math.PI * 2, R = Math.max(innerWidth, innerHeight) * 0.6; EB.motes.push({ x: hx + Math.cos(a) * R, y: hy + Math.sin(a) * R, t: 0, s: 0.2 + Math.random() * 0.1, w: (Math.random() - 0.5) * 0.6 }); }
      for (const p of EB.motes) { p.t += dt * p.s; const dx = hx - p.x, dy = hy - p.y, L = Math.hypot(dx, dy) || 1, v = 70 + 160 * p.t;
        p.x += (dx / L + p.w * dy / L * 0.4) * v * dt; p.y += (dy / L - p.w * dx / L * 0.4) * v * dt;
        const a = Math.min(1, p.t * 3) * Math.min(1, L / 40); g.fillStyle = `rgba(200,236,255,${0.8 * a})`; g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      for (let i = EB.motes.length - 1; i >= 0; i--) if (Math.hypot(hx - EB.motes[i].x, hy - EB.motes[i].y) < 12) EB.motes.splice(i, 1);
      if (burstK > 0 && !EB.burst0) { EB.burst0 = true; const cols = ['#cfeeff', '#ffffff', '#7fd07a', '#5aa85a', '#c8a070', '#ffe9a8', '#8fd0ff'];
        for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, v = (80 + Math.random() * 170) * ok; EB.bits.push({ x: cx + Math.cos(a) * 10, y: cy + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c: cols[i % cols.length], s: i % 4 === 0 ? 5 : i % 2 ? 3 : 2 }); } }
      if (t < EB.charge) EB.burst0 = false;
      if (burstK > 0) { const P = 3, ring = (R, a, col) => { g.fillStyle = col; g.globalAlpha = a; const k = Math.max(16, Math.round(R * 0.9)); for (let i = 0; i < k; i++) { const an = i / k * Math.PI * 2; g.fillRect(Math.round((cx + Math.cos(an) * R) / P) * P, Math.round((cy + Math.sin(an) * R * 0.92) / P) * P, P, P); } g.globalAlpha = 1; };
        ring(14 + 150 * ok * Math.pow(burstK, 0.6), 0.9 * (1 - burstK), '#e8f8ff'); if (burstK > 0.2) ring(10 + 110 * ok * Math.pow((burstK - 0.2) / 0.8, 0.7), 0.7 * (1 - burstK), '#9ad8ff');
        for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2 + 0.3, r0 = 18 + 60 * ok * burstK, r1 = r0 + 26 * ok * (1 - burstK); g.fillStyle = `rgba(230,246,255,${0.8 * (1 - burstK)})`; for (let r = r0; r < r1; r += P) g.fillRect(Math.round((cx + Math.cos(an) * r) / P) * P, Math.round((cy + Math.sin(an) * r) / P) * P, P, P); }
        const R = 20 + 110 * ok * burstK, rg = g.createRadialGradient(cx, cy, 0, cx, cy, R); rg.addColorStop(0, `rgba(220,245,255,${0.35 * (1 - burstK)})`); rg.addColorStop(1, 'rgba(220,245,255,0)'); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
      for (const b of EB.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.94; b.vy *= 0.94; g.globalAlpha = Math.max(0, 1 - b.t / 1.2); g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); g.globalAlpha = 1; }
      for (let i = EB.bits.length - 1; i >= 0; i--) if (EB.bits[i].t > 1.2) EB.bits.splice(i, 1);
      return planetK;
    };
    // every frame: the rows drift, the energy ball plays, and the screen goes once the game takes over
    let last = performance.now(), shown = 0, crossK = -1;
    (function frame(now) {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (innerWidth !== builtW || innerHeight !== builtH) build();
      // (a row whose browser animation could not start is moved here, frame by frame, as before)
      for (const R of rows) if (!R.anim) { R.off = (R.off + R.dir * R.speed * dt + R.span) % R.span; R.el.style.transform = `translateX(${-R.off - R.cw}px)`; }
      for (const fc of document.querySelectorAll('#ls-cards .face')) { const r = fc.getBoundingClientRect(), mid = Math.abs((r.left + r.right) / 2 - innerWidth / 2) < innerWidth * 0.24; fc.style.opacity = mid ? 0.35 : 1; }
      drawLife(now, dt);
      const load = document.getElementById('load'), txt = load ? load.textContent : '';
      const m = /(\d+)%/.exec(txt), want = /Building/.test(txt) || !load ? 100 : m ? +m[1] : shown;
      shown += (want - shown) * Math.min(1, dt * 6); const f = Math.max(0, Math.min(1, shown / 100));
      const pk = energy(now, dt, f);
      if (crossSteps) {
        // (the step under way: the first moments, then the download, then the world being built, then the last stretch to the title)
        let warm = false; try { warm = performance.getEntriesByName('zch-warm').length > 0; } catch (er) {}
        const k = warm ? 3 : /Building/.test(txt) ? 2 : m && +m[1] >= 3 ? 1 : 0;
        if (k !== crossK) {
          crossK = k;
          $('ls-tip').innerHTML = crossSteps.map((n, i) => `<span class="st${i < k ? ' done' : i === k ? ' on' : ''}">${i < k ? '✓ ' : ''}${esc(n)}${i === k ? '…' : ''}</span>`).join('<span class="dot">·</span>');
        }
      }
      $('ls-beam').style.opacity = String(0.25 + 0.75 * f); $('ls-globe').style.opacity = String((0.25 + 0.75 * f) * 0.86 * Math.max(0.05, pk)); life.style.opacity = String((0.25 + 0.75 * f) * pk);
      if (!load) { clearInterval(tipT); clearInterval(cardT); ls.style.opacity = 0; ls.style.pointerEvents = 'none'; setTimeout(() => ls.remove(), 480); return; }
      requestAnimationFrame(frame);
    })(last);
  }
})();
