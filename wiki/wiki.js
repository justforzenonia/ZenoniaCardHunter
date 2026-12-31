'use strict';
// THE HUNTER'S CODEX: the player wiki's page code. One page, many #hash pages (like the example wiki the user showed).
// Everything it shows comes from window.WIKI (data.js, made by tools/build_wiki.py): WIKI.game is read from the game itself
// (tools/wiki_dump_page.js), WIKI.guide is the in-game guide (guide/index.html), section by section.
function wikiStart() {
  const W = window.WIKI, G = W.game;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('en-US');
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const main = $('#main');

  // ---------------------------------------------------------------- the data, indexed
  const KINDS = [['monster', 'Monsters'], ['raid', 'Raid bosses'], ['arcana', 'Arcana'], ['support', 'Support'], ['npc', 'NPCs'], ['hero', 'Heroes'], ['food', 'Food'], ['special', 'Special']];
  const KIND_ONE = { monster: 'Monster', raid: 'Raid boss', arcana: 'Arcana', support: 'Support', npc: 'NPC', hero: 'Hero', food: 'Food', special: 'Special' };
  const KIND_BLURB = {
    monster: 'Every monster of the Wilds, each in its thirteen kinds (Elite, Giant, Frost, Ember…).',
    raid: 'The lost bosses of the raids.', arcana: 'Pure spell cards with moves no monster card has.',
    support: 'Heals, shields and buffs: ten steps of each.', npc: 'Townsfolk and friends who lend a hand in battle.',
    hero: 'Every hero, as a card.', food: 'Cards from the farm, the campfire and the butcher, sold by the goddess.',
    special: 'Chef, Ki and other one-of-a-kind cards.' };
  const CARDS = G.cards.filter(c => c.kind !== 'levelpage');
  const BYID = Object.fromEntries(G.cards.map(c => [c.id, c]));
  const LV = G.level, LVBY = Object.fromEntries(LV.map(l => [l.theme, l]));
  const HEROES = G.classes.filter(c => c.pick);
  const MONS = CARDS.filter(c => (c.kind === 'monster' || c.kind === 'raid') && !c.variant);
  const PORTRAIT = new Set(MONS.map(c => c.id));
  const FAMILY = {}; CARDS.forEach(c => { if (c.variant && c.base) (FAMILY[c.base] = FAMILY[c.base] || []).push(c.id); });
  const TOPICS = []; W.guide.forEach(S => S.topics.forEach(T => TOPICS.push(Object.assign({ sec: S }, T))));
  const TOPIC = Object.fromEntries(TOPICS.map(T => [T.slug, T]));
  const SEC = Object.fromEntries(W.guide.map(S => [S.id, S]));
  const SPOT = Object.fromEntries((W.spot || []).map(P => [P.key, P]));
  const elCol = el => (G.elements[el] || {}).col || '#bbb';
  const elName = el => (G.elements[el] || {}).name || cap(el) || '—';
  const cardImg = id => `img/cards/${encodeURIComponent(id)}.webp`;
  const lvImg = th => `img/level/${encodeURIComponent(th)}.webp`;
  const monImg = id => `img/mon/${encodeURIComponent(id)}.png`;
  const guideImg = f => `img/guide/${encodeURIComponent(f)}`;
  const today = new Date();
  const isNew = d => d && (today - new Date(d + 'T00:00:00')) / 864e5 <= 14;
  const zoneName = z => z == null ? null : (G.zones[z] || {}).name;
  const RK = Object.fromEntries(G.ranks.map(R => [R.r, R]));
  const rankChip = r => { const R = RK[r] || {}, col = R.col === 'rainbow' ? 'linear-gradient(90deg,#ff7a7a,#ffd36a,#8aff9a,#7ac8ff,#c08aff)' : R.col; return `<span class="rk" style="background:${col}" title="${esc(R.title)}">${esc(r)}</span>`; };

  // ---------------------------------------------------------------- small pieces
  const crumbs = list => `<nav class="crumbs" aria-label="You are here">${list.map((x, i) => i < list.length - 1 ? `<a href="${x[1]}">${esc(x[0])}</a><span aria-hidden="true">›</span>` : `<span>${esc(x[0])}</span>`).join('')}</nav>`;
  const elChip = el => el ? `<span class="chip"><i style="background:${elCol(el)}"></i>${esc(elName(el))}</span>` : '';
  const cardTile = (c, sub) => `<a class="cc" href="#card/${encodeURIComponent(c.id)}"><img loading="lazy" decoding="async" src="${cardImg(c.id)}" alt="${esc(c.name)} card" width="230" height="347"><b>${esc(c.name)}</b><small>${sub != null ? sub : esc(KIND_ONE[c.kind] || '') + (c.el ? ' · ' + esc(elName(c.el)) : '')}</small></a>`;
  const lvTile = l => `<a class="case" href="#level/${encodeURIComponent(l.theme)}"><img loading="lazy" src="${lvImg(l.theme)}" alt="${esc(l.name)} level card" width="230" height="347"><b>${esc(l.name)}</b><small>${esc(l.spell || '')}</small></a>`;
  const monTile = c => `<a class="mc" href="#card/${encodeURIComponent(c.id)}"><span class="pt"><img loading="lazy" src="${monImg(c.id)}" alt="${esc(c.name)}" width="288" height="288"></span><b>${esc(c.name)}</b><small><i style="background:${elCol(c.el)}"></i>${esc(c.kind === 'raid' ? 'Raid boss' : zoneName(c.zone) || 'Off the road')}</small></a>`;
  const topicCard = T => `<article class="topic" id="t-${esc(T.slug)}">${T.img ? `<img loading="lazy" src="${guideImg(T.img)}" alt="${esc(T.alt)}" data-zoom>` : ''}<div class="body"><h3><a href="#topic/${esc(T.slug)}">${esc(T.title)}</a>${isNew(T.new) ? '<span class="tag">new</span>' : ''}</h3><div class="prose">${tidyHtml(T.html)}</div></div></article>`;
  // the guide's "new" tags expire after 14 days, as on the guide itself
  function tidyHtml(h) { return h.replace(/<span class="tag"[^>]*data-new="(\d{4}-\d\d-\d\d)"[^>]*>new<\/span>/g, (m, d) => isNew(d) ? '<span class="tag">new</span>' : ''); }
  const gameText = lines => `<div class="game-text">${lines.map(L => `<p class="${L.b ? 'h' : ''}" style="color:${esc(L.c)}">${esc(L.s)}</p>`).join('')}</div>`;
  const related = (name, n = 4, skip) => {
    if (!name || name.length < 4) return [];
    const rx = new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    const a = TOPICS.filter(T => T.slug !== skip && rx.test(T.title)), b = TOPICS.filter(T => T.slug !== skip && !rx.test(T.title) && rx.test(T.text));
    return [...a, ...b].slice(0, n);
  };
  const setTitle = t => { document.title = (t ? t + ' · ' : '') + "Hunter's Codex · Zenonia Card Hunters Wiki"; };

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- THE BACKGROUND: the game's loading screen (js/loadscreen.js)
  // Rows of card backs, five across, each row drifting slowly at its own speed, the rows next to each other going opposite ways
  // (browser animations, so they run on the compositor). Now and then a card back showing beside the page turns over to a real card
  // for a few seconds. Made again when the window's width changes; still, with no turning cards, for reduced motion.
  function cardRows() {
    const box = $('#cardRows'); if (!box) return;
    let builtW = 0;
    const build = () => {
      box.innerHTML = ''; builtW = innerWidth;
      const GAP = 28, CARD = Math.max(60, Math.round(innerWidth / 5 - GAP)), CW = CARD + GAP, CH = Math.round(CARD * 1.4), RH = CH + 24;
      const n = Math.ceil(Math.max(innerWidth, 1280) * 1.25 / CW) + 3;
      for (let r = 0, y = -40; y < Math.max(innerHeight, screen.height || 0) + 40; r++, y += RH) {
        const row = document.createElement('div'); row.className = 'row'; row.style.top = y + 'px'; row.style.gap = GAP + 'px';
        for (let i = 0; i < n * 2; i++) { const im = document.createElement('img'); im.className = 'bk'; im.src = 'img/card_back.png'; im.alt = ''; im.width = CARD; im.height = CH; row.appendChild(im); }
        box.appendChild(row);
        const span = n * CW, A = `translateX(${-CW}px)`, B = `translateX(${-CW - span}px)`, off = Math.random();
        if (reduce) { row.style.transform = `translateX(${-CW - off * span}px)`; continue; }
        const dur = span / (9 + Math.random() * 7) * 1000;
        try { const an = row.animate(r % 2 ? [{ transform: A }, { transform: B }] : [{ transform: B }, { transform: A }], { duration: dur, iterations: Infinity, easing: 'linear' }); an.currentTime = off * dur; }
        catch (e) { row.style.transform = `translateX(${-CW - off * span}px)`; }
      }
    };
    build();
    let rt = 0; addEventListener('resize', () => { if (Math.abs(innerWidth - builtW) < 40) return; clearTimeout(rt); rt = setTimeout(build, 250); });
    if (reduce) return;
    const faces = CARDS.filter(c => c.kind !== 'levelpage');
    setInterval(() => {
      if (document.hidden) return;
      const page = main.getBoundingClientRect(), inner = main.firstElementChild ? main.firstElementChild.getBoundingClientRect() : page;
      const left = Math.max(page.left + 20, inner.left), right = Math.min(page.right - 20, inner.right);
      const ims = [...box.querySelectorAll('.row > img.bk')].filter(im => { const b = im.getBoundingClientRect();
        const h = b.height, w = b.width;
        return b.top > 40 - h * 0.25 && b.bottom < innerHeight + h * 0.25 && b.left > -w * 0.4 && b.right < innerWidth + w * 0.4 && (b.left < left - 40 || b.right > right + 40); });
      const im = ims[Math.floor(Math.random() * ims.length)]; if (!im) return;
      const C = faces[Math.floor(Math.random() * faces.length)], wrap = document.createElement('div'); wrap.className = 'flip';
      wrap.style.width = im.width + 'px'; wrap.style.height = im.height + 'px'; im.replaceWith(wrap); wrap.appendChild(im);
      const face = document.createElement('img'); face.className = 'face'; face.alt = ''; face.src = cardImg(C.id); face.width = im.width; face.height = im.height; wrap.appendChild(face);
      face.onload = () => requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('on')));
      setTimeout(() => { wrap.classList.remove('on'); setTimeout(() => { if (wrap.isConnected) wrap.replaceWith(im); }, 800); }, 4200);
    }, 2600);
  }
  cardRows();

  // ---------------------------------------------------------------- NO ONE PLAYS THE SAME (2026-12-31, the user: "put in the wiki front
  // page, No one plays the same, bottom of the sentence (Create your own Meta) ... look cool and retains peoples attention for 3-5 seconds")
  // Two hands of real cards beside the words turn over one by one into another random deck every 5 seconds, while the number of
  // different 10-card decks the card book can make counts up (n choose 10, over every card but the level pages).
  const META = { every: 5000, step: 140, turn: 380, count: 2800 };
  const metaDecks = () => { let a = 1n; const n = BigInt(CARDS.filter(c => c.kind !== 'levelpage').length); for (let i = 0n; i < 10n; i++) a = a * (n - i) / (i + 1n); return a; };
  function metaBox() {
    const c = '<span class="metac"><span class="in"><img class="bk" src="img/card_back.png" alt=""><img class="fr" alt=""></span></span>';
    return `<section class="meta" id="meta">
        <div class="hand l" aria-hidden="true">${c + c + c}</div>
        <div class="say"><h2><span>No one</span> <span>plays the same</span></h2><p class="own">Create your own Meta</p>
          <p class="cnt"><b id="metaN" aria-label="${metaDecks().toLocaleString('en-US')}">${metaDecks().toLocaleString('en-US')}</b><span>ways to win. Find your own.</span></p></div>
        <div class="hand r" aria-hidden="true">${c + c + c}</div>
      </section>`;
  }
  function metaRun() {
    const box = $('#meta'); if (!box) return;
    const cs = [...box.querySelectorAll('.metac')], pool = CARDS.filter(c => c.kind !== 'levelpage'); let timer = 0, last = [];
    const deal = () => {
      const pickd = []; while (pickd.length < cs.length) { const c = pool[Math.floor(Math.random() * pool.length)].id; if (!pickd.includes(c) && !last.includes(c)) pickd.push(c); }
      last = pickd;
      cs.forEach((el, i) => setTimeout(() => {
        const im = el.querySelector('.fr'), nu = new Image(); el.classList.remove('on');
        nu.onload = () => setTimeout(() => { im.src = nu.src; requestAnimationFrame(() => el.classList.add('on')); }, reduce ? 0 : META.turn);
        nu.src = cardImg(pickd[i]);
      }, reduce ? 0 : i * META.step));
    };
    const again = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!main.contains(box)) return clearInterval(timer); if (document.hidden || box.getBoundingClientRect().bottom < 60) return; deal(); }, META.every); };
    box.querySelectorAll('.hand').forEach(h => { h.onclick = () => { deal(); again(); }; });
    deal(); again();
    const el = $('#metaN'), all = metaDecks(), top = Math.log10(Number(all)); if (reduce) return;
    const t0 = performance.now(), tick = t => {
      if (!main.contains(el)) return; const k = Math.min(1, (t - t0) / META.count), e = 1 - Math.pow(1 - k, 3);
      el.textContent = k >= 1 ? all.toLocaleString('en-US') : BigInt(Math.round(Math.pow(10, top * e))).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------- HOME
  function pageHome() {
    setTitle('');
    const C = G.counts, lvN = LV.length;
    const lv0 = Math.max(0, LV.findIndex(l => l.theme === 'court')), near = k => Math.min(Math.abs(k - lv0), lvN - Math.abs(k - lv0)) < 3;   // (the fan opens on the Court card: the user, 2026-12-30)
    const sample = { monster: 'el_014', raid: 'rz057', arcana: 'sc07', support: 'sup_shield6', npc: 'n101', hero: 'h14', food: 'fc_carrot', special: 'kibomb' };
    const firstOf = k => (BYID[sample[k]] && BYID[sample[k]].kind === k ? sample[k] : (CARDS.find(c => c.kind === k) || {}).id);
    main.innerHTML = `
      ${metaBox()}
      <section class="banner">
        <div>
          <span class="kicker">Player's wiki</span>
          <h1><span class="l1">Hunter's</span><span class="l2">Codex</span></h1>
          <p>Every card, level card, hero, monster and zone of <b>Zenonia Card Hunters</b>, read straight from the game, with the whole how-to-play guide beside them.</p>
          <div class="acts"><a class="btn" href="#cards">Browse the cards <span aria-hidden="true">→</span></a><a class="btn ghost" href="#guide">How to play</a></div>
        </div>
        <div>
          <div class="lvstage" id="lvStage"><div class="ring"></div><div class="fan" id="fan" role="group" aria-label="Level cards">${LV.map((l, k) => `<a class="fc" href="#level/${encodeURIComponent(l.theme)}" data-k="${k}"><img src="${lvImg(l.theme)}" alt="${esc(l.name)} level card" width="230" height="347"${near(k) ? '' : ' loading="lazy"'}></a>`).join('')}</div></div>
          <div class="lvbar"><a class="who" id="homeWho" href="#level"><small id="homeNum"></small><b id="homeName"></b></a>
            <div class="arrows"><button class="round" id="hPrev" type="button" aria-label="Previous level card"><svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="round" id="hNext" type="button" aria-label="Next level card"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>
          </div>
        </div>
      </section>
      ${getGame()}
      <div class="stats">
        <a class="stat" href="#cards"><b>${num(G.bookSize)}</b><span>cards in the card book</span></a>
        <a class="stat" href="#level"><b>${lvN}</b><span>level cards</span></a>
        <a class="stat" href="#monsters"><b>${num(MONS.length)}</b><span>monsters and raid bosses</span></a>
        <a class="stat" href="#heroes"><b>${HEROES.length}</b><span>heroes to play</span></a>
        <a class="stat" href="#world"><b>${G.zones.length}</b><span>zones on the road west</span></a>
        <a class="stat" href="#guide"><b>${TOPICS.length}</b><span>guide topics</span></a>
      </div>
      <div class="sec-head"><h2 class="sec">Card kinds</h2><a class="more" href="#cards">All cards →</a></div>
      <p class="lead">${num(CARDS.length)} cards you can hold, sorted the way the wiki groups them. Every picture is the game's own card face, at rank S.</p>
      <div class="cards">${KINDS.filter(([k]) => C[k]).map(([k, name]) => `<a class="cc" href="#cards?kind=${k}"><img loading="lazy" src="${cardImg(firstOf(k))}" alt="" width="230" height="347"><b>${esc(name)}</b><small>${num(C[k])} cards</small></a>`).join('')}</div>
      <div class="sec-head"><h2 class="sec">Level cards</h2><a class="more" href="#level">The cabinet →</a></div>
      <p class="lead">Cards with no rank: they grow with every kill, for ever.</p>
      <div class="strip">${LV.map(l => `<a class="cc" href="#level/${l.theme}"><img loading="lazy" src="${lvImg(l.theme)}" alt="${esc(l.name)}" width="230" height="347"><b>${esc(l.name)}</b></a>`).join('')}</div>
      <h2 class="sec">Spotlights</h2>
      <p class="lead">Short reading lists from the guide for the big systems.</p>
      <div class="spots">${(W.spot || []).map(P => `<a class="spot" href="#spot/${P.key}">${P.img ? `<img loading="lazy" src="${guideImg(P.img)}" alt="">` : ''}<div><b>${esc(P.name)}</b><small>${esc(P.blurb)}</small></div></a>`).join('')}</div>
      <div class="sec-head"><h2 class="sec">The guide</h2><a class="more" href="#guide">Every section →</a></div>
      <p class="lead">The game's own how-to-play guide, ${W.guide.length} sections and ${TOPICS.length} topics.</p>
      ${sectionGrid()}`;
    // the level cards in a fan: the front card links to its page, a side card comes to the front
    const fan = $('#fan'), fcs = [...fan.children], n = LV.length;
    let idx = 0, timer = 0;
    const show = k => {
      idx = (k + n) % n; const l = LV[idx];
      fcs.forEach((a, j) => { let d = j - idx; if (d > n / 2) d -= n; if (d < -n / 2) d += n; a.dataset.pos = Math.abs(d) > 2 ? 'off' : String(d); a.tabIndex = d === 0 ? 0 : -1; a.setAttribute('aria-hidden', d === 0 ? 'false' : 'true'); });
      $('#homeName').textContent = l.name; $('#homeNum').textContent = `LEVEL CARD ${String(idx + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}${l.spell ? ' · ' + l.spell : ''}`;
      $('#homeWho').href = `#level/${encodeURIComponent(l.theme)}`;
    };
    const auto = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => { if (!main.contains(fan)) return clearInterval(timer); show(idx + 1); }, 5000); };
    fan.onclick = e => { const a = e.target.closest('.fc'); if (!a || a.dataset.pos === '0') return; e.preventDefault(); show(+a.dataset.k); auto(); };
    $('#hPrev').onclick = () => { show(idx - 1); auto(); }; $('#hNext').onclick = () => { show(idx + 1); auto(); };
    const stage = $('#lvStage'); stage.onmouseenter = () => clearInterval(timer); stage.onmouseleave = auto;
    show(lv0); auto();
    metaRun();
    getFill();
  }

  // ---------------------------------------------------------------- GET THE GAME (2026-12-29, the user: "make the wiki the main
  // download page", "just add the download portion into it"). The website's old front page is gone; its Play and Android buttons,
  // their counts and the install steps live here, on the home page (#download jumps to them). The app's size and the game server's
  // address are read from the website (version.json, server.json), so an update or a server move needs no new wiki.
  const L = W.links || {}, SITE = L.site || '';
  function getGame() {
    if (!SITE) return '';
    return `<section class="panel getgame" id="download">
        <h2 class="sec">Get the game</h2>
        <p class="lead">Free. No ads, and no real money, ever.</p>
        <div class="acts">
          <a class="btn" href="${esc(SITE)}play/" data-click="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg><span>Play in your browser</span><small data-count="play" hidden></small></a>
          <a class="btn" href="${esc(SITE)}zenonia-card-hunters.apk" download data-click="download"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5M4 20h16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Download for Android<span id="apkMb"></span></span><small data-count="download" hidden></small></a>
          <p class="live" id="liveNow" hidden></p>
          ${L.discord ? `<a class="btn ghost" href="${esc(L.discord)}" target="_blank" rel="noopener">Join the Discord</a>` : ''}
          <a class="btn ghost" href="${esc(SITE)}changelog.html">What's new</a>
        </div>
        <ol>
          <li>On your Android phone, tap <b>Download for Android</b>.</li>
          <li>Open the downloaded file. Android asks to allow installs from your browser: allow it this once.</li>
          <li>Tap <b>Install</b>, then open Zenonia Card Hunters. It plays sideways, full screen.</li>
        </ol>
        <p class="fine">The app isn't on the Play Store, so Android shows a warning. That is normal for apps installed from a website. Your hero in the app is separate from the browser one: use <b>Send Hero</b> in Settings to move it across.</p>
      </section>`;
  }
  // the counts (tools/serve.py _clicks): the last ones this browser saw at once, then the server's (it can take a minute to wake)
  const GET = { ver: null, srv: null, counts: null };
  try { GET.counts = JSON.parse(localStorage.getItem('zch_site_counts') || 'null'); } catch (e) {}
  const siteJson = f => fetch(`${SITE}${f}?t=${Date.now()}`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  function getDraw() {
    const mb = $('#apkMb'); if (!mb) return;
    if (GET.ver && GET.ver.mb) mb.textContent = ` (${GET.ver.mb} MB)`;
    const C = GET.counts || {};
    [['play', 'played'], ['download', 'downloaded']].forEach(([k, w]) => { const s = $(`[data-count="${k}"]`); if (typeof C[k] === 'number' && C[k] > 0) { s.textContent = `${num(C[k])} ${w}`; s.hidden = false; } });
    const n = $('#liveNow'); if (typeof C.now === 'number' && C.now > 0) { n.innerHTML = `<i></i><b>${num(C.now)}</b> ${C.now === 1 ? 'brave hunter' : 'brave hunters'} playing online`; n.hidden = false; }
  }
  function getFill() {
    getDraw();
    if (!SITE || GET.asked) return;
    GET.asked = true;
    siteJson('version.json').then(v => { GET.ver = v; getDraw(); });
    siteJson('server.json').then(v => {
      if (!v || !/^https:\/\/[a-z0-9.-]+$/i.test(v.server || '')) return;
      GET.srv = v.server;
      return fetch(`${GET.srv}/stats/clicks`, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(c => {
        if (!c) return;
        GET.counts = c; getDraw();
        try { localStorage.setItem('zch_site_counts', JSON.stringify({ play: c.play, download: c.download })); } catch (e) {}
      });
    }).catch(() => {});
  }
  function siteId() {
    let d = null; try { d = localStorage.getItem('zch_device'); } catch (e) {}
    if (!d || !/^[A-Za-z0-9]{12,40}$/.test(d)) {
      d = [...crypto.getRandomValues(new Uint32Array(4))].map(n => n.toString(36).padStart(7, '0')).join('').slice(0, 24);
      try { localStorage.setItem('zch_device', d); } catch (e) {}
    }
    return d;
  }
  // a click is told to the server in the background; only on the website itself, never from a test copy
  main.addEventListener('click', e => {
    const a = e.target.closest('[data-click]');
    if (!a || !GET.srv || navigator.webdriver || !SITE.startsWith(location.origin + '/')) return;
    const u = `${GET.srv}/stats/click?d=${siteId()}&k=${a.dataset.click}`;
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(u))) fetch(u, { method: 'POST', keepalive: true, mode: 'no-cors' }).catch(() => {}); } catch (x) {}
  });
  function pageDownload() { pageHome(); setTitle('Download'); }
  const sectionGrid = () => `<div class="sections">${W.guide.map(S => { const pic = (S.topics.find(T => T.img) || {}).img; return `<a class="sc" href="#guide/${S.id}">${pic ? `<img loading="lazy" src="${guideImg(pic)}" alt="">` : ''}<div><b>${esc(S.title)}</b><small>${S.topics.length} topics</small></div></a>`; }).join('')}</div>`;

  // ---------------------------------------------------------------- HEROES
  function pageHeroes() {
    setTitle('Heroes');
    main.innerHTML = `${crumbs([['Home', '#home'], ['Heroes']])}
      <span class="kicker">Choose a class</span><h1 class="page">Heroes</h1>
      <p class="lead">The ${HEROES.length} heroes on the class screen. Your class decides your basic attack combo and how your stats grow. Pick one for their stats and hero card.</p>
      <div class="heroes" id="heroGrid">${HEROES.map(h => `<a class="hc" href="#hero/${h.i}">${h.card && BYID[h.card] ? `<img class="hcard" src="${cardImg(h.card)}" alt="" width="230" height="347" loading="lazy">` : ''}<small>${esc(h.title || h.style || '')}</small><b>${esc(h.name)}</b><p>${esc(h.blurb || '')}</p></a>`).join('')}</div>
      <p class="note">Some heroes are not on the class screen at first. They are left for you to find in the game.</p>`;
  }
  function pageHero(i) {
    const k = HEROES.findIndex(h => h.i === +i); if (k < 0) return notFound();
    const h = HEROES[k], card = h.card && BYID[h.card], max = key => Math.max(...HEROES.map(x => x[key] || 0));
    setTitle(h.name);
    const prev = HEROES[(k - 1 + HEROES.length) % HEROES.length], next = HEROES[(k + 1) % HEROES.length];
    const rel = related(h.name, 6);
    main.innerHTML = `${crumbs([['Home', '#home'], ['Heroes', '#heroes'], [h.name]])}
      <div class="detail herod">
        <div class="face">
          ${card ? `<img class="card" src="${cardImg(card.id)}" alt="${esc(card.name)} hero card" width="230" height="347" data-zoom><a class="btn ghost" href="#card/${card.id}">The hero card's page →</a>` : ''}
        </div>
        <div>
          <span class="kicker">${esc(h.title || 'Hero')}</span>
          <h1 class="page">${esc(h.name)}</h1>
          <p class="lead">${esc(h.blurb || '')}</p>
          <div class="stats-mini">${[['HP', 'hp'], ['MP', 'mp'], ['ATK', 'atk'], ['SPEED', 'spd']].map(([n, key]) => `<div><small>${n} at level 1</small><b>${h[key]}</b><div class="bar-stat"><i style="width:${Math.round(100 * h[key] / max(key))}%"></i></div></div>`).join('')}</div>
          <div class="facts-wrap"><table class="facts">
            <tr><th>Weapon</th><td>${esc(h.weapon || '—')}</td></tr>
            <tr><th>Fighting style</th><td>${esc(cap(h.style || '—'))}</td></tr>
            ${card ? `<tr><th>Hero card</th><td><a href="#card/${card.id}">${esc(card.name)}</a>: spell <b>${esc(card.spell || '—')}</b>, passive <b>${esc(h.trait || card.trait || '—')}</b></td></tr>` : ''}
          </table></div>
          ${rel.length ? `<h2 class="sec">In the guide</h2><div class="topics">${rel.map(topicCard).join('')}</div>` : ''}
          <div class="prevnext"><a href="#hero/${prev.i}">← <span>${esc(prev.name)}</span></a><a href="#hero/${next.i}"><span>${esc(next.name)}</span> →</a></div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- CARDS
  const PAGE = 96;
  let lastList = null;
  // WHAT A CARD DOES, for searching (2026-12-26): the sentences of its own info page, without the ones every card has (its opening
  // line, power and cooldown, the combo tip, the rank). The spell's own words and the passive count before its twist and element.
  const cardDoes = c => c.does || (c.does = (() => {
    const out = [[], []]; let part = '';
    for (const l of c.lines || []) {
      if (l.b) { part = /^SPELL/.test(l.s) ? 'spell' : /^PASSIVE/.test(l.s) ? 'passive' : ''; continue; }
      if (!part || /^Power \d|^Cast it right after/.test(l.s)) continue;
      out[/^(Twist|Element)\b/.test(l.s) ? 1 : 0].push(l.s.replace(/^◆ /, ''));
    }
    return out;
  })());
  // how well a card matches: 0 its name, 1 its spell, passive, kind or element, 2 what it does, 3 its twist or element bonus, 9 not at all;
  // and for 2 and 3 the sentence that matched, to show under the card
  function cardHit(c, q) {
    const has = (t, w) => t.toLowerCase().includes(w), ws = q.split(/\s+/), all = t => t && ws.every(w => has(t, w));
    if (all(c.name)) return [0];
    if (all([c.name, c.spell, c.trait, KIND_ONE[c.kind], c.el && elName(c.el)].filter(Boolean).join(' '))) return [1];
    const D = cardDoes(c); for (const k of [0, 1]) { const l = D[k].find(all); if (l) return [2 + k, l]; }
    const every = [c.name, c.spell, c.trait, KIND_ONE[c.kind], c.el && elName(c.el), ...D[0], ...D[1]].filter(Boolean).join(' ');
    return all(every) ? [3, [...D[0], ...D[1]].find(l => ws.some(w => has(l, w)))] : [9];
  }
  // the matching sentence, cut to the part around the word
  function hitText(l, q) {
    const w = q.split(/\s+/)[0]; let i = l.toLowerCase().indexOf(w); if (i < 0) i = 0;
    let a = l.length > 84 ? Math.max(0, i - 34) : 0; if (a) a = l.indexOf(' ', a) + 1;
    let z = l.length > 84 ? Math.min(l.length, a + 80) : l.length; if (z < l.length) z = Math.max(l.lastIndexOf(' ', z), i + w.length);
    return (a ? '…' : '') + mark(l.slice(a, z), w) + (z < l.length ? '…' : '');
  }
  function filterCards(p) {
    const q = (p.q || '').trim().toLowerCase();
    let L = CARDS.filter(c => (!p.kind || c.kind === p.kind) && (!p.el || c.el === p.el));
    if (q) L = L.map(c => [c, cardHit(c, q)]).filter(x => x[1][0] < 9).sort((a, b) => a[1][0] - b[1][0]).map(([c, h]) => { c.why = h[1] ? hitText(h[1], q) : null; return c; });   // (the best matches first; else the card book's order)
    else L.forEach(c => { c.why = null; });
    if (p.sort === 'name') L = L.slice().sort((a, b) => a.name.localeCompare(b.name));
    return L;
  }
  function pageCards(p) {
    setTitle('Cards');
    const els = Object.keys(G.elements);
    main.innerHTML = `${crumbs([['Home', '#home'], ['Cards']])}
      <span class="kicker">The card book</span><h1 class="page">Cards</h1>
      <p class="lead">Every card you can hold: ${num(CARDS.length)} of them, each with its spell, its passive and its words as the game writes them. Cards are shown at rank S. The twelve level cards have <a href="#level">their own cabinet</a>.</p>
      <div class="kinds" id="kinds" role="group" aria-label="Card kind">${[['', 'All', CARDS.length], ...KINDS.filter(([k]) => G.counts[k]).map(([k, n]) => [k, n, G.counts[k]])].map(([k, n, c]) => `<button type="button" data-k="${k}">${esc(n)}<span>${num(c)}</span></button>`).join('')}</div>
      <div class="filters">
        <label>Search<input id="fq" type="search" placeholder="Name, spell or what it does…" value="${esc(p.q || '')}" autocomplete="off"></label>
        <label>Kind<select id="fk"><option value="">All kinds</option>${KINDS.filter(([k]) => G.counts[k]).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('')}</select></label>
        <label>Element<select id="fe"><option value="">All elements</option>${els.map(e => `<option value="${e}">${esc(elName(e))}</option>`).join('')}</select></label>
        <label>Order<select id="fs"><option value="">Card book order</option><option value="name">Name, A to Z</option></select></label>
      </div>
      <div class="count-row"><b id="fcount"></b><button class="linkbtn" id="freset" type="button">Clear filters</button></div>
      <div class="cards" id="grid"></div>
      <div class="more-row"><button class="btn ghost" id="fmore" type="button">Show more</button></div>`;
    const st = { q: p.q || '', kind: p.kind || '', el: p.el || '', sort: p.sort || '', n: PAGE };
    $('#fk').value = st.kind; $('#fe').value = st.el; $('#fs').value = st.sort;
    const draw = (keep) => {
      const L = filterCards(st); lastList = L.map(c => c.id);
      if (!keep) st.n = PAGE;
      $('#grid').innerHTML = L.length ? L.slice(0, st.n).map(c => cardTile(c, c.why || undefined)).join('') : '<p class="empty">No card matches that. Try a shorter word, or clear the filters.</p>';
      $('#fcount').textContent = `${num(L.length)} / ${num(CARDS.length)} cards`;
      $('#fmore').parentNode.hidden = L.length <= st.n;
      $('#kinds').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === st.kind));
      const qs = new URLSearchParams(); ['q', 'kind', 'el', 'sort'].forEach(k => st[k] && qs.set(k, st[k]));
      const h = '#cards' + (qs.toString() ? '?' + qs : ''); if (location.hash !== h) history.replaceState(null, '', h);
    };
    $('#fq').oninput = e => { st.q = e.target.value; draw(); };
    $('#fk').onchange = e => { st.kind = e.target.value; draw(); };
    $('#fe').onchange = e => { st.el = e.target.value; draw(); };
    $('#fs').onchange = e => { st.sort = e.target.value; draw(); };
    $('#kinds').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.kind = b.dataset.k; $('#fk').value = st.kind; draw(); };
    $('#freset').onclick = () => { Object.assign(st, { q: '', kind: '', el: '', sort: '' }); $('#fq').value = ''; $('#fk').value = ''; $('#fe').value = ''; $('#fs').value = ''; draw(); };
    $('#fmore').onclick = () => { st.n += PAGE; draw(true); };
    draw();
  }
  function pageCard(id) {
    const c = BYID[id]; if (!c || c.kind === 'levelpage') return notFound();
    setTitle(c.name);
    const base = c.base && BYID[c.base], fam = c.variant ? [c.base, ...(FAMILY[c.base] || [])] : FAMILY[c.id] ? [c.id, ...FAMILY[c.id]] : null;
    const portrait = PORTRAIT.has(c.id) ? c.id : base && PORTRAIT.has(base.id) ? base.id : null;
    const E = G.elements[c.el] || {}, weak = (c.kind === 'monster' || c.kind === 'raid') && E.weakTo;
    const hero = c.kind === 'hero' && HEROES.find(h => h.card === c.id);
    const list = lastList && lastList.includes(c.id) ? lastList : CARDS.map(x => x.id), k = list.indexOf(c.id);
    const prev = BYID[list[(k - 1 + list.length) % list.length]], next = BYID[list[(k + 1) % list.length]];
    const lives = c.zone != null ? `<a href="#world">${esc(zoneName(c.zone))}</a>${c.also && c.also.length ? `, also ${c.also.map(z => esc(zoneName(z))).join(', ')}` : ''}${c.variant ? ' (in the Wilds of that zone, as one of its kinds)' : ''}` : null;
    const rows = [
      ['Kind', `<a href="#cards?kind=${c.kind}">${esc(KIND_ONE[c.kind])}</a>${c.variant ? ` · ${esc(cap(c.variant))} kind of <a href="#card/${c.base}">${esc(base ? base.name : c.base)}</a>` : ''}`],
      ['Spell', c.spell ? `<b>${esc(c.spell)}</b>${c.arch ? ` · ${esc(cap(c.arch))}` : ''}` : null],
      ['Element', c.el ? `${elChip(c.el)} ${esc(E.desc ? cap(E.desc) : '')}` : null],
      ['Weak to', weak ? elChip(weak) + ' <span style="color:var(--dim)">(+25% damage; it resists its own element)</span>' : null],
      ['Passive', c.passives && c.passives.length ? c.passives.map(P => `<b>${esc(P.name)}</b>${P.desc && P.desc !== P.name ? ` (${esc(P.desc)})` : ''}`).join(', ') : null],
      ['Lives in', lives || ((c.kind === 'monster') ? 'Off the road: black holes, rifts, the tower and other places' : null)],
      ['Get it', c.food ? `The goddess's FOOD CARDS tab (${esc(c.food.group)}), for ${num(c.food.price)} ${esc(c.food.itemName)}` : null],
      ['Its buff', c.food ? `${esc(c.food.buff)}: ${esc(c.food.text)}` : null],
      ['Hero', hero ? `<a href="#hero/${hero.i}">${esc(hero.name)}</a>, a hero you can play` : null],
    ].filter(r => r[1]);
    const rel = related(c.name, 4);
    main.innerHTML = `${crumbs([['Home', '#home'], ['Cards', '#cards'], [KIND_ONE[c.kind], `#cards?kind=${c.kind}`], [c.name]])}
      <div class="detail">
        <div class="face">
          <img class="card" src="${cardImg(c.id)}" alt="${esc(c.name)} card" width="230" height="347" data-zoom>
          ${portrait ? `<div class="portrait"><img class="pix" src="${monImg(portrait)}" alt="${esc(c.name)} in the game" width="288" height="288"></div>` : ''}
        </div>
        <div>
          <span class="kicker">${esc(KIND_ONE[c.kind])}${c.raid && c.kind !== 'raid' ? ' · raid' : ''}</span>
          <h1 class="page">${esc(c.name)}</h1>
          <div class="chips">${elChip(c.el)}${c.arch ? `<span class="chip">${esc(cap(c.arch))}</span>` : ''}${c.variant ? `<span class="chip">${esc(cap(c.variant))}</span>` : ''}</div>
          <h2 class="sec" style="margin-top:18px">In the game's words</h2>
          <p class="lead" style="font-size:16px;margin-bottom:10px">The card's own info page, at rank S.</p>
          ${gameText(c.lines)}
          <div class="facts-wrap"><table class="facts">${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table></div>
          ${c.hp ? `<div class="stats-mini">${[['HP', c.hp], ['Damage', c.dmg], ['Speed', c.spd]].map(([n, v]) => `<div><small>${n} (base)</small><b>${v}</b></div>`).join('')}</div>` : ''}
          ${fam ? `<h2 class="sec">All ${fam.length} versions</h2><p class="lead" style="font-size:16px">The base card and its ${fam.length - 1} kinds: each kind turns the spell to its own element, or makes it bigger.</p><div class="strip">${fam.map(f => BYID[f]).filter(Boolean).map(f => cardTile(f, esc(f.variant ? cap(f.variant) : 'Base'))).join('')}</div>` : ''}
          ${rel.length ? `<h2 class="sec">In the guide</h2><div class="topics">${rel.map(topicCard).join('')}</div>` : ''}
          <div class="prevnext"><a href="#card/${prev.id}">← <span>${esc(prev.name)}</span></a><a href="#card/${next.id}"><span>${esc(next.name)}</span> →</a></div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- LEVEL CARDS
  const lvInfo = () => (LV[0] && LV[0].info || '').replace(/\s*\(level \d+[^)]*\)/, '').replace(/Sell it for Souls \(\d+ now, /, 'Sell it for Souls (');
  // a level card's own info page, less the growth rules (on the cabinet page) and the RANK lines (a level card has no rank)
  function lvLines(L) {
    const out = []; let skip = false;
    for (const x of L) { if (/^A LEVEL card/.test(x.s)) continue; if (x.b) skip = /^RANK$/.test(x.s); if (!skip) out.push(x); }
    return out;
  }
  function pageLevel() {
    setTitle('Level cards');
    const P = SPOT.levelcards;
    main.innerHTML = `${crumbs([['Home', '#home'], ['Level cards']])}
      <span class="kicker">The LEVEL tab</span><h1 class="page">Level cards</h1>
      <p class="lead">${LV.length} cards with no rank. Each is one of a kind, and each grows from the kills you make while it is in your deck or spell slots, with no level cap.</p>
      <div class="vpanel"><h3>How they grow, in the game's words</h3><p style="margin:0;color:var(--dim)">${esc(lvInfo())}</p></div>
      <h2 class="sec">The cabinet</h2>
      <div class="cabinet">${LV.map(lvTile).join('')}</div>
      ${P ? `<p style="margin-top:18px"><a class="btn ghost" href="#spot/levelcards">Read about level cards in the guide →</a></p>` : ''}`;
  }
  function pageLevelOne(th) {
    const l = LVBY[th]; if (!l) return notFound();
    setTitle(l.name);
    const k = LV.indexOf(l), prev = LV[(k - 1 + LV.length) % LV.length], next = LV[(k + 1) % LV.length];
    const rel = related(l.name, 6);
    main.innerHTML = `${crumbs([['Home', '#home'], ['Level cards', '#level'], [l.name]])}
      <div class="detail vio">
        <div class="face"><img class="card" src="${lvImg(l.theme)}" alt="${esc(l.name)} level card" width="230" height="347" data-zoom></div>
        <div>
          <span class="kicker" style="color:var(--violet)">Level card${l.short ? ' · ' + esc(l.short) : ''}</span>
          <h1 class="page">${esc(l.name)}</h1>
          <div class="chips">${elChip(l.el)}<span class="chip">Starts at LV ${l.startLv}</span><span class="chip">No level cap</span></div>
          <div class="facts-wrap"><table class="facts">
            <tr><th>Spell</th><td><b>${esc(l.spell || '—')}</b></td></tr>
            ${l.desc ? `<tr><th>What it does</th><td>${esc(l.desc)}</td></tr>` : ''}
            ${l.trait ? `<tr><th>Passive</th><td><b>${esc(l.trait)}</b></td></tr>` : ''}
            ${l.mp ? `<tr><th>At LV ${l.startLv}</th><td>${l.mp} MP · cooldown ${l.cd} s</td></tr>` : ''}
          </table></div>
          ${l.lines && l.lines.length ? `<h2 class="sec" style="margin-top:22px">In the game's words</h2>${gameText(lvLines(l.lines))}` : ''}
          ${rel.length ? `<h2 class="sec">In the guide</h2><div class="topics">${rel.map(topicCard).join('')}</div>` : ''}
          <div class="prevnext"><a href="#level/${prev.theme}">← <span>${esc(prev.name)}</span></a><a href="#level/${next.theme}"><span>${esc(next.name)}</span> →</a></div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- MONSTERS and the WORLD
  function pageMonsters(p) {
    setTitle('Monsters');
    const tabs = [['', 'All'], ...G.zones.map(Z => [String(Z.i), Z.name]), ['off', 'Off the road'], ['raid', 'Raid bosses']];
    const ok = (c, f) => !f ? true : f === 'raid' ? c.kind === 'raid' : f === 'off' ? c.kind !== 'raid' && c.zone == null : c.kind !== 'raid' && String(c.zone) === f;
    main.innerHTML = `${crumbs([['Home', '#home'], ['Monsters']])}
      <span class="kicker">The Monster Book</span><h1 class="page">Monsters</h1>
      <p class="lead">${MONS.length} monsters and raid bosses, each with its card. Every regular monster also comes in thirteen kinds (Elite, Giant, Frost, Ember, Venom, Storm, Shadow, Radiant, Stone, Gale, Ancient, Little and Crystal), each its own card. In the game, every ${G.book.every} new pages of the book pay a reward, and kills earn mastery stars: ${G.book.mastery.map(M => `${M.n} kills +${M.pct}%`).join(', ')} damage.</p>
      <div class="kinds" id="ztabs" role="group" aria-label="Where it lives">${tabs.map(([k, n]) => `<button type="button" data-k="${k}">${esc(n)}<span>${MONS.filter(c => ok(c, k)).length}</span></button>`).join('')}</div>
      <div class="mons" id="mgrid"></div>`;
    let f = p.z || '';
    const draw = () => {
      $('#mgrid').innerHTML = MONS.filter(c => ok(c, f)).map(monTile).join('');
      $('#ztabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === f));
      const h = '#monsters' + (f ? '?z=' + f : ''); if (location.hash !== h) history.replaceState(null, '', h);
      lastList = MONS.filter(c => ok(c, f)).map(c => c.id);
    };
    $('#ztabs').onclick = e => { const b = e.target.closest('button'); if (b) { f = b.dataset.k; draw(); } };
    draw();
  }
  function pageWorld() {
    setTitle('World');
    const off = MONS.filter(c => c.kind !== 'raid' && c.zone == null);
    const row = L => `<div class="row">${L.map(c => `<a href="#card/${c.id}"><img loading="lazy" src="${monImg(c.id)}" alt="">${esc(c.name)}</a>`).join('')}</div>`;
    main.innerHTML = `${crumbs([['Home', '#home'], ['World']])}
      <span class="kicker">The road west</span><h1 class="page">World</h1>
      <p class="lead">The zones of the Wilds, from the sunny fields to the end of the world. Each has its own monsters and its own range of card ranks.</p>
      ${G.zones.map(Z => `<section class="zone"><h3>${esc(Z.name)} <small>ZONE ${Z.i + 1}</small></h3>
        <p>${esc(Z.desc)}</p><div><span style="color:var(--dim);margin-right:8px">Card ranks</span><span class="ranks">${rankChip(Z.ranks[0])}<span aria-hidden="true">→</span>${rankChip(Z.ranks[1])}</span></div>
        ${row(MONS.filter(c => c.zone === Z.i))}<p><a href="#monsters?z=${Z.i}">Its monsters in the Monster Book →</a></p></section>`).join('')}
      ${off.length ? `<section class="zone"><h3>Off the road</h3><p>Monsters that live in black holes, rifts, the tower and other places away from the road.</p>${row(off)}</section>` : ''}
      <section class="zone"><h3>Raid bosses</h3><p>The lost bosses of the raids.</p>${row(MONS.filter(c => c.kind === 'raid'))}</section>
      ${SEC.world ? `<p><a class="btn ghost" href="#guide/world">The world, in the guide →</a></p>` : ''}`;
  }

  // ---------------------------------------------------------------- GUIDE
  function pageGuide() {
    setTitle('Guide');
    main.innerHTML = `${crumbs([['Home', '#home'], ['Guide']])}
      <span class="kicker">How to play</span><h1 class="page">The guide</h1>
      <p class="lead">The game's own guide: ${W.guide.length} sections, ${TOPICS.length} topics, with screenshots from the game.</p>
      <h2 class="sec" style="margin-top:10px">Spotlights</h2>
      <div class="spots">${(W.spot || []).map(P => `<a class="spot" href="#spot/${P.key}">${P.img ? `<img loading="lazy" src="${guideImg(P.img)}" alt="">` : ''}<div><b>${esc(P.name)}</b><small>${esc(P.blurb)}</small></div></a>`).join('')}</div>
      <h2 class="sec">Sections</h2>${sectionGrid()}`;
  }
  function pageSection(id, hl) {
    const S = SEC[id]; if (!S) return notFound();
    setTitle(S.title);
    const k = W.guide.indexOf(S), prev = W.guide[k - 1], next = W.guide[k + 1];
    main.innerHTML = `${crumbs([['Home', '#home'], ['Guide', '#guide'], [S.title]])}
      <span class="kicker">Guide · section ${k + 1} of ${W.guide.length}</span><h1 class="page">${esc(S.title)}</h1>
      ${S.lead ? `<p class="lead">${tidyHtml(S.lead)}</p>` : ''}
      ${preHtml(S)}
      <nav class="toc" aria-label="Topics in this section">${S.topics.map(T => `<a href="#topic/${T.slug}">${esc(T.title)}</a>`).join('')}</nav>
      <div class="topics">${S.topics.map(topicCard).join('')}</div>
      ${S.notes.map(n => `<div class="note prose">${tidyHtml(n)}</div>`).join('')}
      <div class="prevnext">${prev ? `<a href="#guide/${prev.id}">← <span>${esc(prev.title)}</span></a>` : '<span></span>'}${next ? `<a href="#guide/${next.id}"><span>${esc(next.title)}</span> →</a>` : ''}</div>`;
  }
  // tables and notes the guide puts above a section's topics (the Controls key tables), two side by side
  const preHtml = S => (S.pre && S.pre.length) ? `<div class="pre">${S.pre.map(n => /^<table/.test(n) ? `<div class="prose panel">${tidyHtml(n)}</div>` : `<div class="note prose">${tidyHtml(n)}</div>`).join('')}</div>` : '';
  function pageTopic(sl) {
    const T = TOPIC[sl]; if (!T) return notFound();
    setTitle(T.title);
    const L = T.sec.topics, k = L.indexOf(T), prev = L[k - 1], next = L[k + 1];
    main.innerHTML = `${crumbs([['Home', '#home'], ['Guide', '#guide'], [T.sec.title, '#guide/' + T.sec.id], [T.title]])}
      <span class="kicker">${esc(T.sec.title)}</span><h1 class="page" style="font-size:clamp(28px,4.6vw,46px)">${esc(T.title)}${isNew(T.new) ? '<span class="tag">new</span>' : ''}</h1>
      <div class="one-topic">${T.img ? `<img src="${guideImg(T.img)}" alt="${esc(T.alt)}" data-zoom>` : ''}<div class="prose">${tidyHtml(T.html)}</div></div>
      <div class="prevnext">${prev ? `<a href="#topic/${prev.slug}">← <span>${esc(prev.title)}</span></a>` : `<a href="#guide/${T.sec.id}">← <span>${esc(T.sec.title)}</span></a>`}${next ? `<a href="#topic/${next.slug}"><span>${esc(next.title)}</span> →</a>` : ''}</div>`;
  }
  function pageSpot(key) {
    const P = SPOT[key]; if (!P) return notFound();
    setTitle(P.name);
    const L = P.topics.map(s => TOPIC[s]).filter(Boolean), S = P.section && SEC[P.section];
    const extra = key === 'levelcards' ? `<div class="cabinet" style="margin-bottom:22px">${LV.map(lvTile).join('')}</div>` : key === 'regression' ? `<div class="strip">${['devour', 'court'].filter(t => LVBY[t]).map(t => lvTile(LVBY[t])).join('')}</div>` : '';
    main.innerHTML = `${crumbs([['Home', '#home'], ['Guide', '#guide'], [P.name]])}
      <span class="kicker">Spotlight</span><h1 class="page">${esc(P.name)}</h1>
      <p class="lead">${S && S.lead ? tidyHtml(S.lead) : esc(P.blurb)}</p>
      ${extra}${S ? preHtml(S) : ''}
      <div class="topics">${L.map(topicCard).join('')}</div>
      ${S ? S.notes.map(n => `<div class="note prose">${tidyHtml(n)}</div>`).join('') : ''}
      ${S ? `<p style="margin-top:18px"><a class="btn ghost" href="#guide/${S.id}">The whole ${esc(S.title)} section →</a></p>` : ''}`;
  }
  function notFound() {
    setTitle('Not found');
    main.innerHTML = `${crumbs([['Home', '#home'], ['Not found']])}<h1 class="page">Nothing here</h1><p class="lead">This page does not exist, or it moved in an update. Try the search, or go back to the <a href="#home">home page</a>.</p>`;
  }

  // ---------------------------------------------------------------- the router
  const ROUTES = { home: pageHome, download: pageDownload, heroes: pageHeroes, hero: pageHero, cards: pageCards, card: pageCard, level: p => p.arg ? pageLevelOne(p.arg) : pageLevel(),
    monsters: pageMonsters, world: pageWorld, guide: p => p.arg ? pageSection(p.arg) : pageGuide(), topic: p => pageTopic(p.arg), spot: p => pageSpot(p.arg) };
  const NAV = { hero: 'heroes', card: 'cards', topic: 'guide', spot: 'guide' };
  function route() {
    let h = decodeURIComponent(location.hash.slice(1) || 'home');
    if (h === 'main') return;
    const [path, qs] = h.split('?'), [name, ...rest] = path.split('/'), arg = rest.join('/');
    const p = Object.fromEntries(new URLSearchParams(qs || '')); p.arg = arg;
    const fn = ROUTES[name];
    if (!fn) notFound();
    else if (['hero', 'card'].includes(name)) fn(arg); else fn(p);
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === (NAV[name] || name)));
    window.scrollTo(0, 0);
    if (name === 'download' && $("#download")) $("#download").scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', route);

  // ---------------------------------------------------------------- search
  const IDX = [];
  CARDS.forEach(c => IDX.push({ g: 'Cards', t: c.name, s: [KIND_ONE[c.kind], c.spell, c.el && elName(c.el)].filter(Boolean).join(' · '), h: '#card/' + c.id, img: cardImg(c.id), x: [c.trait, c.passives && c.passives.map(p => p.name).join(' '), ...cardDoes(c)[0]].join(' ') }));
  LV.forEach(l => IDX.push({ g: 'Level cards', t: l.name, s: `Level card · ${l.spell || ''}`, h: '#level/' + l.theme, img: lvImg(l.theme), x: l.desc || '' }));
  HEROES.forEach(h => IDX.push({ g: 'Heroes', t: h.name, s: `Hero · ${h.title || h.weapon || ''}`, h: '#hero/' + h.i, x: h.blurb || '', img: h.card && BYID[h.card] ? cardImg(h.card) : null }));
  G.zones.forEach(Z => IDX.push({ g: 'World', t: Z.name, s: 'Zone · ' + Z.desc, h: '#monsters?z=' + Z.i, x: '' }));
  (W.spot || []).forEach(P => IDX.push({ g: 'Guide', t: P.name, s: 'Spotlight · ' + P.blurb, h: '#spot/' + P.key, x: '' }));
  W.guide.forEach(S => IDX.push({ g: 'Guide', t: S.title, s: `Guide section · ${S.topics.length} topics`, h: '#guide/' + S.id, x: '' }));
  TOPICS.forEach(T => IDX.push({ g: 'Guide', t: T.title, s: T.sec.title + ' · ' + T.text.slice(0, 140), h: '#topic/' + T.slug, x: T.text, gimg: T.img }));
  IDX.forEach(e => { e.tl = e.t.toLowerCase(); e.sl = e.s.toLowerCase(); e.xl = (e.x || '').toLowerCase(); });
  function score(e, q, words) {
    if (e.tl === q) return 100;
    if (e.tl.startsWith(q)) return 80;
    if (e.tl.split(/[^a-z0-9']+/).some(w => w.startsWith(q))) return 65;
    if (e.tl.includes(q)) return 55;
    if (words.every(w => e.tl.includes(w))) return 50;
    if (words.every(w => e.sl.includes(w))) return 30;
    if (words.every(w => e.xl.includes(w))) return 15;
    return 0;
  }
  const mark = (s, q) => { const i = s.toLowerCase().indexOf(q); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
  const box = $('#search'), qi = $('#q'), res = $('#searchRes');
  let sel = 0, lastFocus = null;
  function runSearch() {
    const q = qi.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    if (!q) { res.innerHTML = `<div class="none">Type a card, monster, hero or anything from the guide: <i>Devour</i>, <i>fishing</i>, <i>Regret</i>, <i>Ki</i>…</div>`; return; }
    const hits = IDX.map(e => [score(e, q, words), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1].t.length - b[1].t.length).slice(0, 60);
    if (!hits.length) { res.innerHTML = '<div class="none">Nothing matches that. Try a shorter word.</div>'; return; }
    const groups = []; hits.forEach(([s, e]) => { let g = groups.find(x => x.g === e.g); if (!g) groups.push(g = { g: e.g, L: [] }); if (g.L.length < 10) g.L.push(e); });
    let n = 0;
    res.innerHTML = groups.map(g => `<div class="grp">${esc(g.g)}</div>` + g.L.map(e => {
      const pic = e.img ? `<img src="${e.img}" alt="" loading="lazy">` : e.gimg ? `<img class="sq" style="object-fit:cover;image-rendering:auto" src="${guideImg(e.gimg)}" alt="" loading="lazy">` : '<span style="width:34px;flex:none;text-align:center;color:var(--gold2)">◆</span>';
      return `<a href="${e.h}" role="option" data-n="${n++}">${pic}<span class="t"><b>${mark(e.t, q)}</b><small>${esc(e.s)}</small></span></a>`;
    }).join('')).join('');
    sel = 0; mark2();
  }
  const items = () => [...res.querySelectorAll('a')];
  function mark2() { items().forEach((a, i) => { a.classList.toggle('sel', i === sel); a.setAttribute('aria-selected', i === sel); }); const a = items()[sel]; if (a) a.scrollIntoView({ block: 'nearest' }); }
  function openSearch() { lastFocus = document.activeElement; box.hidden = false; qi.value = ''; runSearch(); qi.focus(); document.body.style.overflow = 'hidden'; }
  function closeSearch() { box.hidden = true; document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('#searchBtn').onclick = openSearch; $('#searchClose').onclick = closeSearch;
  box.addEventListener('click', e => { if (e.target === box) closeSearch(); else if (e.target.closest('a')) closeSearch(); });
  qi.addEventListener('input', runSearch);
  qi.addEventListener('keydown', e => {
    const L = items();
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(L.length - 1, sel + 1); mark2(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark2(); }
    else if (e.key === 'Enter') { const a = L[sel]; if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); closeSearch(); } }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!box.hidden) closeSearch(); else if (!$('#zoom').hidden) $('#zoom').hidden = true; return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName);
    if (box.hidden && !typing && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); openSearch(); }
  });

  // ---------------------------------------------------------------- picture zoom
  main.addEventListener('click', e => { const im = e.target.closest('img[data-zoom]'); if (!im) return; const z = $('#zoom'); z.querySelector('img').src = im.currentSrc || im.src; z.querySelector('img').alt = im.alt; z.querySelector('img').classList.toggle('pix', /\/(cards|level)\//.test(im.src)); z.hidden = false; });
  $('#zoom').onclick = () => { $('#zoom').hidden = true; };

  // ---------------------------------------------------------------- footer
  $('#foot').innerHTML = `<div class="in"><div><p><b style="color:var(--text)">Hunter's Codex</b>, the player wiki for Zenonia Card Hunters.</p>
    <p>Cards, monsters, heroes and zones read from game v${esc(G.version)} on ${esc(G.made)}. Wiki built ${esc(W.built)}.</p>
    <p>Zenonia Card Hunters is a fan project built from the original Zenonia sprites (Gamevil, 2009).</p></div>
    <div>${L.play ? `<p><a href="${esc(L.play)}" rel="noopener">Play the game in your browser</a></p>` : ''}${L.discord ? `<p><a href="${esc(L.discord)}" rel="noopener">Community Discord</a></p>` : ''}<p>Search: press <kbd>/</kbd></p></div></div>`;
  route();
}
// data.js is big (every card's words): if it failed to arrive (a dropped connection), fetch it again, a few times, before
// saying so on the page
(function wikiBoot() {
  if (window.WIKI) return wikiStart();
  let n = 0;
  const fail = () => { document.getElementById('main').innerHTML = '<h1 class="page">Could not load the wiki</h1><p class="lead">The wiki\'s data did not arrive. Check your connection and <a href="" onclick="location.reload();return false">reload the page</a>.</p>'; };
  const load = () => {
    const s = document.createElement('script'); s.src = 'data.js?retry=' + Date.now();
    s.onload = () => (window.WIKI ? wikiStart() : fail());
    s.onerror = () => (++n < 4 ? setTimeout(load, 700 * n) : fail());
    document.body.appendChild(s);
  };
  load();
})();
