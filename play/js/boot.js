// The game's loader. index.html loads this file fresh every time (?v=), and it fetches every script itself:
// on this PC the local server sometimes stalls a big download (assets/data.js is ~2 MB) and cuts it off, which used
// to leave a black screen. Each file is fetched with a time limit and retried until it arrives whole, then all of
// them run in order.
(async function boot() {
  // LIVE UPDATES FOR THE PHONE APP (2026-11-20; the user: "can the game be updated directly from the apk so dont have to
  // redownload a new apk"). The app carries a built-in copy of the game. When it starts online and the website (window.ZCH_SITE)
  // has a NEWER build, a <base> tag points every relative address at the website's play/ folder and the website's own boot.js
  // runs instead, so the newest code, data and art load from there (the art pack is kept in the phone's cache by its version).
  // The save stays where it is (the page's own storage). Offline, slow (LIVE.wait) or a build that failed here before
  // (zch_live_bad), it plays the built-in copy. window.ZCH_APK_BUILD keeps the app's own build for the update card (appupdate.js).
  const LIVE = { wait: 4000, ask: 20000, bad: 'zch_live_bad' };
  const liveNative = () => !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform());
  const liveTime = t => { const m = /-(\d{14})$/.exec(String(t || '')); return m ? m[1] : '0'; };
  // E17 (2026-11-27): on mobile data (the phone says cellular, Data Saver, or a 2G/3G-speed link) the newer build is not
  // downloaded without asking: a calm card over the loading screen offers DOWNLOAD NOW or LATER (LATER plays the installed copy).
  // Where the phone does not say what connection it is on, it updates as before.
  const liveMetered = () => { const c = navigator.connection; if (!c) return false; return c.type === 'cellular' || c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ''); };
  const liveAsk = () => {
    let metered = false; try { metered = liveMetered(); } catch (e) {}
    if (!metered) return Promise.resolve(true);
    // (2026-12-29, THE STUCK LOADING SCREEN: this card stood at z-index 20 under the loading screen's 50, so on mobile data, or any
    // link the phone calls 3G, the app waited for ever on a question nobody could see. It stands over it now, and with no answer
    // in LIVE.ask ms the installed copy starts by itself.)
    return new Promise(give => {
      let given = false; const done = yes => { if (given) return; given = true; window.ZCH_ASKING = 0; give(yes); };
      window.ZCH_ASKING = 1;
      try {
        const box = document.createElement('div');
        box.style.cssText = 'position:fixed;left:50%;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);z-index:78;width:min(420px, calc(100vw - 32px));' +
          'box-sizing:border-box;padding:14px 16px;border-radius:12px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.95);box-shadow:0 4px 18px rgba(0,0,0,0.55);' +
          'font:600 15px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;text-align:center;opacity:0;transition:opacity 0.5s ease;';
        const msg = document.createElement('div'); msg.style.cssText = 'line-height:1.35;margin-bottom:12px;';
        msg.textContent = 'A new version of the game is ready. You seem to be on mobile data, and it can be up to about 25 MB. Download it now? With no answer, the installed version starts.';
        const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;';
        const btn = (txt, bg, fg) => { const b = document.createElement('button'); b.textContent = txt;
          b.style.cssText = `font:inherit;font-size:14px;padding:9px 16px;border-radius:9px;border:1px solid #d8a850;background:${bg};color:${fg};cursor:pointer;`; return b; };
        const now = btn('Download now', '#6a4a1a', '#ffe9a8'), later = btn('Later', 'transparent', '#e6dcc0');
        const pick = yes => { box.style.opacity = '0'; setTimeout(() => box.remove(), 550); done(yes); };
        now.addEventListener('click', e => { e.stopPropagation(); pick(true); });
        later.addEventListener('click', e => { e.stopPropagation(); pick(false); });
        for (const el of [box, now, later]) el.addEventListener('pointerdown', e => e.stopPropagation());
        row.append(now, later); box.append(msg, row); document.body.appendChild(box);
        setTimeout(() => { box.style.opacity = '1'; }, 30);
        setTimeout(() => { if (!given) pick(false); }, LIVE.ask);
      } catch (e) { done(false); }
    });
  };
  if (!window.ZCH_LIVE && window.ZCH_SITE && window.ZCH_BUILD && (liveNative() || /[?&]livetest=1/.test(location.search))) {
    window.ZCH_APK_BUILD = window.ZCH_BUILD;
    // (2026-12-29, js/rescue.js: PLAY THE INSTALLED VERSION, an update that would not finish, or two loads in a row that never reached
    // the title: this time the copy inside the app is played and the website is not asked)
    window.ZCH_CAN_INST = 1; let inst = !!(window.zchRescue && zchRescue.fails >= 2); try { inst = inst || !!sessionStorage.getItem('zch_installed'); } catch (e) {}
    window.ZCH_ASKING = inst ? 0 : 1;   // (js/rescue.js holds its own update card until this is settled: one question at a time)
    if (!inst) try {
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), LIVE.wait);
      const html = await (await fetch(`${window.ZCH_SITE}play/index.html?t=${Date.now()}`, { cache: 'no-store', signal: ac.signal })).text();
      const m = /window\.ZCH_BUILD\s*=\s*'([^']+)'/.exec(html); let bad = null; try { bad = localStorage.getItem(LIVE.bad); } catch (e) {}
      if (m && liveTime(m[1]) > liveTime(window.ZCH_BUILD) && bad !== m[1]) {
        const src = await (await fetch(`${window.ZCH_SITE}play/js/boot.js?v=${m[1]}`, { cache: 'no-store', signal: ac.signal })).text();
        clearTimeout(tm);
        if (/const FILES = \[/.test(src) && await liveAsk()) {
          window.ZCH_ASKING = 0; window.ZCH_LIVE = m[1]; window.ZCH_BUILD = m[1];
          const b = document.createElement('base'); b.href = `${window.ZCH_SITE}play/`; document.head.prepend(b);
          const s = document.createElement('script'); s.textContent = src + `\n//# sourceURL=${window.ZCH_SITE}play/js/boot.js`; document.body.appendChild(s);
          return;
        }
      }
      clearTimeout(tm);
    } catch (e) {}
    window.ZCH_ASKING = 0;
  }
  // C4 (2026-11-27): assets/cave_maps.js is not in this list: it is fetched after the title is up (zchLateScript, js/origcaves.js).
  // C8 (2026-11-27): assets/vehicles.js (the old four-way vehicle sheet's frames, unused) is gone; vehicles8.js is the one in use.
  // (2026-12-19, tester: the card Storage screen) js/cardstore.js runs right after js/home.js: it wraps the chest's updateStorage /
  // drawStorage, so autosell.js and confirmask.js (later) still wrap it from outside.
  const FILES = ['assets/data.js', 'assets/z2fields.js', 'assets/items2.js', 'assets/card_frames.js', 'assets/chef_body.js', 'assets/archer_body.js', 'assets/regret_body.js', 'assets/blade_body.js', 'assets/custom_banks.js', 'assets/cave_arch.js', 'assets/extra_npcs.js', 'assets/extra_npcs2.js', 'assets/raid_bosses.js', 'assets/raid_bosses2.js', 'assets/traps.js', 'assets/objects2.js', 'assets/vehicles8.js', 'assets/home_art.js', 'assets/spell_fx.js', 'assets/spellcraft.js', 'assets/kiblast.js', 'assets/hollow_fx.js', 'assets/level_fx.js', 'assets/holy_runes.js', 'assets/ring_glow.js', 'assets/extra_fx.js', 'js/i18n.js', 'js/core.js', 'js/savepack.js', 'js/objects2.js', 'js/sfx.js', 'js/defs.js', 'js/folk.js',
    'js/style.js', 'js/effects.js', 'js/combat.js', 'js/worldgen.js', 'js/beachmap.js', 'js/world.js', 'js/wildsdaily.js', 'js/townair.js', 'js/plateaus.js', 'js/townterrace.js', 'js/fieldpatches.js', 'js/villagegrass.js', 'js/hearth088.js', 'js/frostroad.js', 'js/cliffshapes.js', 'js/openplaces.js', 'js/zoneshapes.js', 'js/props.js', 'js/caves.js', 'js/rifts.js', 'js/journey.js', 'js/daynight.js', 'js/events.js', 'js/dining.js', 'js/pet.js', 'js/wanderers.js', 'js/story.js', 'js/rent.js', 'js/titles.js', 'js/safepoints.js', 'js/dojo.js', 'js/towns.js', 'js/mimic.js', 'js/sideareas.js', 'js/ki.js',
    'js/houses.js', 'js/ui.js', 'js/heroparts.js', 'js/charmake.js', 'js/heropartner.js', 'js/partnerstyle.js', 'js/weaponlook.js', 'js/inventory.js', 'js/invscene.js', 'js/loadouts.js', 'js/deckplus.js', 'js/charsheet.js', 'js/invextras.js', 'js/layers.js', 'js/guard.js', 'js/foeguard.js', 'js/foecharge.js', 'js/foeroles.js', 'js/combopay.js', 'js/riposte.js', 'js/elemreact.js', 'js/dmgfont.js', 'js/hitfeel.js', 'js/elemweak.js', 'js/flawless.js', 'js/breather.js', 'js/foewindup.js', 'js/statustimer.js', 'js/laststretch.js', 'js/lootsweep.js', 'js/rally.js', 'js/foeturns.js', 'js/calmfoes.js','js/combattitles.js','js/foeelite.js', 'js/cards.js', 'js/hud.js', 'js/combotimer.js', 'js/cardchain.js', 'js/ecnegun.js', 'js/reacthint.js', 'js/aimmark.js','js/gacha.js', 'js/quests.js', 'js/tips.js', 'js/pvp.js', 'js/training.js', 'js/trainreact.js', 'js/buffbar.js', 'js/dev.js', 'js/storybeats.js', 'js/layerscene.js', 'js/chapters.js', 'js/daily.js', 'js/bosses.js', 'js/shadowself.js', 'js/trials.js', 'js/landmarks.js', 'js/townlife.js', 'js/chi.js', 'js/wellquest.js', 'js/sidequests.js', 'js/kibomb.js', 'js/pachinko.js', 'js/casino.js', 'js/cabinet.js', 'js/questmark.js',
    'js/home.js', 'js/cardstore.js', 'js/rainyday.js', 'js/shop.js', 'js/season.js', 'js/tower.js', 'js/collection.js', 'js/sites.js', 'js/animals.js', 'js/nodes.js', 'js/farmyard.js', 'js/farmrow.js', 'js/craft.js', 'js/folkday.js', 'js/curios.js', 'js/farmboard.js', 'js/farmplus.js', 'js/relichall.js', 'js/bondcards.js', 'js/deckcircuit.js', 'js/evilgate.js', 'js/layerswords.js', 'js/durability.js', 'js/raidcards.js', 'js/raids.js', 'js/hollowsoul.js', 'js/thankyou.js', 'js/tentfolk.js', 'js/homelife.js', 'js/gamelog.js', 'js/skillforms.js', 'js/arcana2.js', 'js/bgm.js', 'js/vehicles.js', 'js/coop.js', 'js/net.js', 'js/netlink.js', 'js/nettrade.js', 'js/netduel.js', 'js/netparty.js', 'js/netboss.js', 'js/netquest.js', 'js/netfarm.js', 'js/netdungeon.js', 'js/netpets.js', 'js/netplay.js', 'js/netsocial.js', 'js/netsfx.js', 'js/netsidekick.js', 'js/main.js', 'js/extrafx.js', 'js/lvslot.js', 'js/arcana2gift.js', 'js/unlocks.js', 'js/settings.js', 'js/touch.js', 'js/gamepad.js', 'js/savearchive.js', 'js/book.js', 'js/arcanabook.js', 'js/followfix.js', 'js/radar.js', 'js/beltmove.js', 'js/sessionrecap.js', 'js/mirror.js', 'js/lookchat.js', 'js/cues.js', 'js/savemark.js', 'js/pats.js', 'js/musicrest.js', 'js/photo.js', 'js/bedtime.js', 'js/diary.js', 'js/dojolesson.js', 'js/journal.js', 'js/ascension.js', 'js/weeklyraid.js', 'js/twilight.js', 'js/altar.js', 'js/starmoon.js', 'js/regretveil.js', 'js/bladesurge.js', 'js/levelmarks.js', 'js/rockcaves.js', 'js/origcaves.js', 'js/cavetraps.js', 'js/cavemap.js', 'js/cavehazards.js', 'js/desert.js', 'js/vehsound.js', 'js/phonetype.js', 'js/savefile.js', 'js/credits.js', 'js/staticmode.js', 'js/appupdate.js', 'js/cloudsave.js', 'js/feedback.js', 'js/playcount.js', 'js/fpsmeter.js', 'js/deckcursor.js', 'js/bigsummon.js', 'js/travelpoints.js', 'js/goddess.js', 'js/roadfolk.js', 'js/wildfinds.js', 'js/z2links.js', 'js/fusionguide.js', 'js/bondpick.js', 'js/tidyworld.js', 'js/wildswalk.js', 'js/goddesstown.js', 'js/butcher.js', 'js/towngates.js', 'js/z2tint.js', 'js/fieldgrass.js', 'js/morecards.js', 'js/market.js', 'js/marketcheck.js', 'js/cavepath.js', 'js/foodcards.js', 'js/cavetreasure.js', 'js/dungeoncontents.js', 'js/rankladder.js', 'js/housevisitors.js', 'js/mail.js', 'js/thankyoukind.js', 'js/soulawaken.js', 'js/soulengrave.js', 'js/echohall.js', 'js/booksouls.js', 'js/levelsell.js', 'js/soulframes.js', 'js/levelcards.js', 'js/levelcast.js', 'js/bossreach.js', 'js/housemail.js', 'js/appbridge.js', 'js/heart.js', 'js/calmpop.js', 'js/lvmail.js', 'js/rank.js', 'js/homecoming.js', 'js/booktech.js', 'js/loadhero.js', 'js/titlecircle.js', 'js/touchkeys.js', 'js/devguard.js', 'js/perfmemo.js', 'js/perflight.js', 'js/hudbake.js', 'js/invasion.js', 'js/invgate.js', 'js/invmore.js', 'js/invmore2.js', 'js/endgaterows.js', 'js/statsmemo.js', 'js/cardsearch.js', 'js/partnermemory.js', 'js/saveslots.js', 'js/daytoday.js', 'js/waitchip.js', 'js/luxhome.js', 'js/wildfish.js', 'js/desertguard.js', 'js/zscreens.js', 'js/ztownspots.js', 'js/journalhub.js', 'js/winterhearth.js', 'js/lanternnight.js', 'js/hatgifts.js', 'js/momentletters.js', 'js/bedstory.js', 'js/firstgoals.js', 'js/firstday.js', 'js/beachstart.js', 'js/firstwow.js', 'js/comeback.js', 'js/retention.js', 'js/eventbanner.js', 'js/gameevents.js', 'js/playtestfix.js', 'js/zonemood.js', 'js/talkcircuit.js', 'js/lagreport.js', 'js/funnel.js', 'js/calmstart.js', 'js/touchwords.js', 'js/phonefit.js', 'js/autosell.js', 'js/confirmask.js', 'js/navrepeat.js', 'js/homeroad.js', 'js/goddessvisit.js', 'js/goddessmail.js', 'js/changelog.js', 'js/phonepills.js', 'js/puzzle.js', 'js/riftguard.js', 'js/langpick.js', 'js/invcards.js', 'js/regression.js', 'js/goldspark.js', 'js/goldcards.js', 'js/lvreveal.js', 'js/lvbalance.js', 'js/cardfoil.js', 'js/layerfinisher.js', 'js/onemanarmy.js', 'js/kipick.js', 'js/onlineraid.js', 'js/raidtrader.js', 'js/castlight.js', 'js/raidhub.js', 'js/pearl.js', 'js/layerart.js', 'js/msgfeed.js', 'js/lagfix_xf.js', 'js/lagfix_cd.js', 'js/hubtapguard.js', 'js/advcard.js', 'js/debuffs.js', 'js/stardebuffs.js', 'js/orscream.js', 'js/martialgod.js', 'js/omegabrain.js', 'js/orshield.js', 'js/netcare.js', 'js/netfeel.js', 'js/nethand.js', 'js/netpack.js', 'js/netlight.js', 'js/dimfarm.js', 'js/omegaranked.js', 'js/smartrival.js', 'js/quality.js', 'js/curselight.js', 'js/trackfold.js', 'js/onechance.js', 'js/rewardcards.js', 'js/constellation.js', 'js/raidlevel.js', 'js/guardsign.js', 'js/shardshop.js', 'js/farmskills.js', 'js/sidewild.js', 'js/sidepaths.js', 'js/stay.js', 'js/trip.js', 'js/slotstrip.js', 'js/evening.js', 'js/hunt.js', 'js/cozy.js', 'js/tales.js', 'js/slotplus.js', 'js/visit.js', 'js/crowd.js', 'js/worlddmg.js', 'js/early.js', 'js/travelfast.js', 'js/layerwarm.js', 'js/rankseason.js', 'js/lockon.js', 'js/fxlimit.js', 'js/locks.js', 'js/lastspot.js', 'js/farmhush.js', 'js/zspark.js', 'js/kispark.js', 'js/goldcast.js', 'js/layerslash.js', 'js/omegachain.js', 'js/towermix.js', 'js/abyss.js', 'js/abyssseason.js', 'js/abysstrail.js', 'js/abysspath.js', 'js/towerfit.js', 'js/towermenu.js', 'js/towerroad.js', 'js/towermarket.js', 'js/rankjoin.js', 'js/pixfont.js', 'js/softworld.js'];
  // (C1, 2026-11-27: on the website and in the app files are cached by build id, so a visit only downloads what a new build
  // changed; on this PC (no build id) every load still fetches fresh copies, so edits always show)
  const v = window.ZCH_BUILD || Date.now(), status = document.getElementById('load'), cacheMode = window.ZCH_BUILD ? 'default' : 'no-store', netMode = window.ZCH_FRESH ? 'reload' : cacheMode;   // (netMode: LOAD A FRESH COPY, js/rescue.js, passes the browser's own copies by)
  try { if (status && sessionStorage.getItem('zch_autostart') === '1') status.textContent = 'Building your new world…'; } catch (e) {}
  // NEVER STUCK WITHOUT A WORD (2026-12-29, the user: "game does not work its stuck on loading screen"): when the message under the
  // logo has not changed for STUCK.ms, or start-up failed (main.js calls zchStuck with the error), a calm card names the step it
  // stopped at and offers TRY AGAIN (a reload; the save is not touched). It goes away by itself if loading moves on.
  const STUCK = { ms: 60000, card: null };
  const stuckHide = () => { if (STUCK.card) { STUCK.card.remove(); STUCK.card = null; } };
  window.zchStuck = why => {
    if (window.zchRescue) { zchRescue.open(why); return; }   // (js/rescue.js has the whole help; the card below is only for a page without it)
    if (STUCK.card || !document.body || !document.getElementById('load')) return;
    const box = STUCK.card = document.createElement('div');
    box.style.cssText = 'position:fixed;left:50%;bottom:max(18px, env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(440px, calc(100vw - 32px));' +
      'box-sizing:border-box;padding:12px 16px;border-radius:12px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.96);box-shadow:0 4px 18px rgba(0,0,0,0.55);' +
      'font:600 15px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;text-align:center;';
    const msg = document.createElement('div'); msg.style.cssText = 'line-height:1.35;margin-bottom:6px;'; msg.textContent = 'Loading has stopped. Your save is safe.';
    const at = document.createElement('div'); at.style.cssText = 'font-size:13px;color:#e6dcc0;margin-bottom:10px;overflow-wrap:anywhere;'; at.textContent = `Stopped at: ${String(why || '').slice(0, 160)}`;
    const b = document.createElement('button'); b.textContent = 'Try again';
    b.style.cssText = 'font:inherit;padding:9px 20px;border-radius:9px;border:1px solid #d8a850;background:#6a4a1a;color:#ffe9a8;cursor:pointer;';
    b.addEventListener('click', e => { e.stopPropagation(); location.reload(); });
    box.addEventListener('pointerdown', e => e.stopPropagation()); box.append(msg, at, b); document.body.appendChild(box);
  };
  { let last = '', since = performance.now();
    const look = setInterval(() => {
      const el = document.getElementById('load'); if (!el) { clearInterval(look); stuckHide(); return; }
      let bytes = 0; for (const k in PROG.got) bytes += PROG.got[k] || 0;   // (still downloading is not stuck)
      const now = performance.now(), t = el.textContent + '|' + bytes;
      if (t !== last || document.hidden) { if (t !== last && STUCK.card) stuckHide(); last = t; since = now; return; }
      if (now - since > STUCK.ms && !window.zchRescue) window.zchStuck(el.textContent);
    }, 1000); }
  // THE LOADING BAR (2026-11-08, release prep): every download reports its bytes, and the message under the logo becomes
  // "Loading… 42%" over a thin gold bar. (core.js replaces the message with 'Building the world…' once the scripts run.)
  // (2026-12-29: the art file is about 25 MB but its size only came with its first bytes, so the bar stood at 99% through the whole
  // download, which looked stuck. Its size is guessed from the start (packBytes), and the real one takes over when it is known.)
  const PACK_GUESS = 27.2 * 1048576, PROG = window.zchProg = { got: {}, want: { 'assets/pack.bin': PACK_GUESS }, at: 0 };
  const progShow = force => {
    const now = performance.now(); if (!status || (!force && now - PROG.at < 120)) return; PROG.at = now;
    let g = 0, w = 0; for (const k in PROG.want) { const t = k === 'assets/pack.bin' && PROG.first || PROG.want[k]; w += t; g += Math.min(PROG.got[k] || 0, t); }
    const pct = PROG.top = Math.max(PROG.top || 0, w ? Math.min(99, Math.floor(100 * g / w)) : 0), mb = (g / 1048576).toFixed(1);   // (never steps back when a big file's size arrives late)
    status.textContent = `Loading… ${pct}%`;   // (the bar itself is the loading screen's circuit, js/loadscreen.js, which reads this percent)
  };
  // A download is only given up when it STALLS (no new bytes for a while), never for being slow: over a real phone
  // connection the 12 MB art pack takes many seconds, and the old fixed limits (0.5 s, then 2 s, 4 s…) cut it off every
  // time. (A stalled request on this PC's local server never recovers, so a short stall still gets a quick retry.)
  // (C2: GOT[url] is the try that brought a file whole; 0 means the plain build-id address, which the browser keeps in its cache)
  // (2026-12-29: the short first limits are for this PC's local server only. On the website and in the app a phone's signal that paused for
  // 1.5 s threw the 27 MB art file away and began it again from nothing; there every try waits 12 s for the next bytes)
  const GOT = {};
  async function getBytes(url, onPart) {
    for (let attempt = 0; attempt < 8; attempt++) {
      const ac = new AbortController(), stallMs = onPart && PROG.early ? 15000 : Math.max(window.ZCH_BUILD ? 12000 : 0, attempt ? Math.min(12000, 3000 * attempt) : 1500);
      let timer = setTimeout(() => ac.abort(), stallMs); const poke = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), onPart && PROG.early ? 15000 : stallMs); };
      try {
        const r = await fetch(`${url}?v=${v}${attempt ? '_' + attempt : ''}`, { signal: ac.signal, cache: attempt ? 'no-store' : netMode });
        // (2026-11-20, the user: "stuck in loading" on the website) GitHub Pages sends files gzipped, and its content-length is the
        // ZIPPED size while the body arrives unzipped and bigger, so the whole-file check failed every time: a zipped reply is not size-checked
        const zipped = !!r.headers.get('content-encoding'), want = zipped ? 0 : +(r.headers.get('content-length') || 0); if (want) PROG.want[url] = want; PROG.got[url] = 0; poke();
        let buf;
        if (r.body && r.body.getReader) {
          // C7 (2026-11-27): when the size is known the bytes go straight into one buffer of that size, instead of a list of
          // pieces plus a joined copy (twice the pack in memory while it arrived); an unknown or wrong size joins pieces as before
          const rd = r.body.getReader(); let parts = [], n = 0, one = want ? new Uint8Array(want) : null;
          for (;;) {
            const { done, value } = await rd.read(); if (done) break;
            if (one && n + value.length <= want) one.set(value, n); else { if (one) { parts.push(one.subarray(0, n)); one = null; } parts.push(value); }
            n += value.length; PROG.got[url] = n; poke(); progShow(); if (onPart) onPart(n, () => { if (one) return one; const u = new Uint8Array(n); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return u; });
          }
          if (one && n === want) buf = one.buffer;
          else { if (one) parts = [one.subarray(0, n)]; const u8 = new Uint8Array(n); let o = 0; for (const p of parts) { u8.set(p, o); o += p.length; } buf = u8.buffer; }
        } else buf = await r.arrayBuffer();
        clearTimeout(timer);
        // (2026-12-08, the user's phone: the app runs at https://localhost and fetches the website's files from github.io, another
        // site. There the browser hides content-encoding but shows content-length, the ZIPPED size, so a whole gzipped file came out
        // bigger than "want" and every bundle counted as broken: the app fell back to loading single files the website doesn't
        // have and marked the new build bad. A file cut short is never bigger than its size, so "at least want" still catches it.)
        if (r.ok && buf.byteLength && (!want || buf.byteLength >= want)) { PROG.got[url] = PROG.want[url] = buf.byteLength; progShow(true); GOT[url] = attempt; return buf; }   // only a whole file counts
      } catch (e) { clearTimeout(timer); }
      PROG.got[url] = 0;
      if (status) status.textContent = `Loading… (retrying ${url.split('/').pop()})`;
    }
    throw new Error('could not load ' + url);
  }
  // THE ART FILE CARRIES ON WHERE IT STOPPED (2026-12-29): 27 MB in one piece, and one lost connection began it again from nothing, so
  // on a weak signal the loading screen stood at 99% for good. What has arrived is kept, and the next try asks only for the rest
  // (Range: bytes=n-). A host that can't do that gives the whole file again. The pack's own index says how long it must be. Only tries
  // that bring nothing new count toward giving up.
  async function getPack(url, onPart) {
    let buf = new Uint8Array(PACK_GUESS + 1048576), n = 0, dry = 0, range = true;
    const size = () => { if (n < 4) return 0; const h = 4 + new DataView(buf.buffer).getUint32(0, true); if (n < h) return 0;
      if (size.v) return size.v; const ix = JSON.parse(new TextDecoder('utf-8').decode(buf.subarray(4, h))); let end = 0;
      for (const k in ix) if (k[0] !== '#') end = Math.max(end, ix[k][0] + ix[k][1]); return size.v = h + end; };
    for (let go = 0; dry < 8 && go < 80; go++) {
      const ac = new AbortController(), ms = window.ZCH_BUILD || PROG.early ? 15000 : go ? Math.min(12000, 3000 * go) : 1500, was = n, part = n > 0 && range;
      let timer = setTimeout(() => ac.abort(), ms); const poke = () => { clearTimeout(timer); timer = setTimeout(() => ac.abort(), ms); };
      try {
        const r = await fetch(`${url}?v=${v}${go ? '_' + go : ''}`, { signal: ac.signal, cache: go ? 'no-store' : netMode, ...(part ? { headers: { Range: `bytes=${n}-` } } : {}) });
        if (!r.ok) throw new Error('art file: ' + r.status);
        if (r.status !== 206) n = 0;   // (the whole file from its start)
        poke(); const rd = r.body.getReader();
        for (;;) {
          const { done, value } = await rd.read(); if (done) break;
          if (n + value.length > buf.length) { const big = new Uint8Array(Math.max(n + value.length, Math.ceil(buf.length * 1.25))); big.set(buf.subarray(0, n)); buf = big; }
          buf.set(value, n); n += value.length; if (n > PROG.want[url]) PROG.want[url] = n; PROG.got[url] = n; poke(); progShow();
          if (size.v || size()) PROG.want[url] = size.v;
          if (onPart) onPart(n, () => buf.subarray(0, n));
        }
        clearTimeout(timer);
        if (size() && n === size.v) { PROG.got[url] = PROG.want[url] = n; progShow(true); return buf.subarray(0, n); }
        if (size.v && n > size.v) { n = 0; range = false; size.v = 0; }   // (not this file's bytes: from the start again, whole)
      } catch (e) { clearTimeout(timer); }
      if (n > was) dry = 0; else { dry++; if (part && dry >= 3) range = false; }
      await new Promise(y => setTimeout(y, Math.min(3000, 400 * (dry + 1))));
    }
    throw new Error('could not load ' + url);
  }
  const getText = url => getBytes(url).then(b => new TextDecoder('utf-8').decode(b));
  // C4 (2026-11-27): files fetched and run after start-up, when first needed (the rock caves' original maps, assets/cave_maps.js
  // 1.2 MB, are fetched in idle time once the title is up, or when a cave is entered first: js/origcaves.js). Same retries and
  // build-id caching as the start-up files; each file is fetched and run once (a failed try may be asked for again).
  const LATE = {};
  window.zchLateScript = url => LATE[url] || (LATE[url] = getText(url).then(src => {
    const s = document.createElement('script'); s.textContent = src + `
//# sourceURL=${url}`; document.body.appendChild(s); return true;
  }, e => { delete LATE[url]; throw e; }));
  // every image in one file (tools/build_pack.py): one request instead of hundreds. If it won't come, the images load one by one as before.
  // Big downloads crawl on this PC (about 1.5 MB/s), so the pack is kept in the browser's cache, under its version: only new art downloads it again.
  async function packBytes(onPart) {
    const ver = (await getText('assets/pack.ver')).trim(), key = `pack-${ver}`; let box = null;
    // STUCK LOADING (2026-12-29): a browser store that never answered held the loading screen at 99% for good. Each step has a time
    // limit now; past it the art is simply downloaded, as on a first visit (and not put in the store that time).
    const inTime = (p, ms) => new Promise((y, n) => { const t = setTimeout(() => n(new Error('the art store did not answer')), ms); p.then(x => { clearTimeout(t); y(x); }, e => { clearTimeout(t); n(e); }); });
    try { box = await inTime(caches.open('zch-pack'), 5000); const hit = await inTime(box.match(key), 8000); if (hit) { const kept = await inTime(hit.arrayBuffer(), 25000); delete PROG.want['assets/pack.bin']; progShow(true); return kept; } } catch (e) { box = null; }
    const b = await getPack('assets/pack.bin', onPart);
    // C7 (2026-11-27): the Response takes its own copy of the bytes, so no extra slice() copy of the 22 MB pack is made here
    if (box) box.keys().then(old => Promise.all(old.map(k => box.delete(k)))).then(() => box.put(key, new Response(b))).catch(() => {});
    return b;
  }
  // THE BEACH FIRST (2026-12-26, the 30 minute list R4: a new player waited for 27 MB before the first picture). The pack begins with the
  // pictures the title, a new hero's creation, the beach and Hearthvale need (tools/first_pack.json, '#first' in its index). Somebody
  // with no hero on this device yet starts as soon as that part is here; the rest keeps arriving behind the title, and a picture asked
  // for before its bytes are in simply waits for them (core.js img). Everyone with a hero waits for the whole pack, as always.
  const packRead = u8 => { const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = dv.getUint32(0, true); return { bytes: u8.subarray(4 + n), index: JSON.parse(new TextDecoder('utf-8').decode(u8.subarray(4, 4 + n))), base: 4 + n }; };
  const newHere = (() => { try { return ![1, 2, 3].some(k => localStorage.getItem('zenonia_card_hunters_v1' + (k > 1 ? '_s' + k : ''))); } catch (e) { return false; } })();
  const pack = location.search.includes('nopack') ? (delete PROG.want['assets/pack.bin'], Promise.resolve(null)) : new Promise(done => {
    let early = null, head = 0, need = 0;
    const onPart = !newHere ? null : (n, all) => {
      if (early || need < 0) return;
      if (!head && n > 4) { const u = all(); head = 4 + new DataView(u.buffer, u.byteOffset, 4).getUint32(0, true); }
      if (head && !need && n >= head) { const f = packRead(all()).index['#first']; need = f ? head + f[0] : -1; if (f) PROG.first = need; }
      if (need > 0 && n >= need) { const P = packRead(all()); early = P; PROG.early = true; P.have = n - P.base; P.wait = []; try { performance.mark('zch-first-art'); } catch (e) {} done(P); }
    };
    packBytes(onPart).then(b => {
      const P = packRead(b instanceof Uint8Array ? b : new Uint8Array(b)); if (!early) { done(P); return; }
      early.bytes = P.bytes; early.have = Infinity; const q = early.wait; early.wait = []; q.forEach(f => f()); try { performance.mark('zch-all-art'); } catch (e) {}
    }).catch(() => { if (!early) { done(null); return; } early.have = -1; const q = early.wait; early.wait = []; q.forEach(f => f()); });   // (the rest would not come: those pictures are asked for one by one)
  });
  // (live, the website's game in the app: if it errors while starting and never reaches the title, or never gets there at all,
  // that build is marked bad and the app restarts on its built-in copy, so a broken website can't leave the app stuck)
  const liveErr = { n: 0 }, liveOnErr = () => { liveErr.n++; };
  if (window.ZCH_LIVE) { addEventListener('error', liveOnErr); addEventListener('unhandledrejection', liveOnErr); }
  // SMOOTHER START-UP (2026-11-29): a breath for the browser between pieces of start-up work, so the loading screen draws a frame
  // and a tap is answered: the next animation frame, then the task after it (or 50 ms at most: a hidden tab gets no frames).
  // window.zchBreathe is used by core.js and main.js's start-up too.
  const breathe = window.zchBreathe = () => new Promise(r => { let d = 0; const go = () => { if (!d) { d = 1; r(); } }; try { requestAnimationFrame(() => setTimeout(go, 0)); } catch (e) {} setTimeout(go, 50); });
  // START-UP WORK IN STEPS (2026-11-29): a script whose own start-up work is long (js/fieldpatches.js, js/plateaus.js) hands it over as
  // a generator: zchBootJob(name, steps) says true when boot.js will run it, a slice at a time with breaths, before the NEXT script
  // runs (so every later file finds it done, as before); false when the script must do it at once itself (inside a release bundle
  // of several files, where the next file follows straight on: tools/zch_bundle.py gives such a file a bundle of its own).
  const JOBS = { on: false, q: [] };
  window.zchBootJob = (name, it) => { if (!JOBS.on || !it || typeof it.next !== 'function') return false; JOBS.q.push([name, it]); return true; };
  const runJobs = async () => {
    let at = performance.now();
    while (JOBS.q.length) {
      const [name, it] = JOBS.q.shift();
      try { for (let r = it.next(); !r.done; r = it.next()) if (performance.now() - at > 12) { await breathe(); at = performance.now(); } }
      catch (e) { console.warn(name + ':', e); }
    }
  };
  // Every file of a list, fetched at once and run in order, each as its own script (development, and the fallback for a release)
  async function runFiles(list) {
    if (!list.length) { window.ASSET_PACK = await pack; return true; }
    // the biggest file goes alone on this PC: its local server stalled it when it had to race the others. LIST2 item 18
    // (2026-11-28): a release build (website, app) has no such server, so there every download starts at once
    const first = getText(list[0]); if (!window.ZCH_BUILD) await first.catch(() => {});
    // C5 (2026-11-27): the Zenonia 2 prototype's maps and links (assets/z2fields.js 571 KB, js/z2links.js) are only fetched
    // when worldgen.js turns the prototype on (const Z2V_ON = true); off, they are skipped (every use of them is guarded)
    const Z2_OPT = new Set(['assets/z2fields.js', 'js/z2links.js']);
    let wgP = null; const wgText = () => wgP || (wgP = getText('js/worldgen.js'));
    const texts = list.map((f, i) => !i ? first : f === 'js/worldgen.js' ? wgText() : Z2_OPT.has(f) ? wgText().then(w => /const Z2V_ON = true/.test(w) ? getText(f) : null, () => getText(f)) : getText(f));   // all the rest start at once…
    window.ASSET_PACK = await pack;
    // (2026-11-29: the scripts run in order as before, but after ~25 ms of them the browser gets a breath before the next one,
    // so the loading screen keeps moving: before, all ~300 ran in one 3-4 s task. Nothing else runs in between except the
    // browser's own work and timers, as between the release build's bundles.)
    let ranAt = performance.now();
    for (let i = 0; i < list.length; i++) {   // …and run in order
      if (performance.now() - ranAt > 25) { await breathe(); ranAt = performance.now(); }
      let src;
      try { src = await texts[i]; } catch (e) {
        if (window.ZCH_LIVE) { try { localStorage.setItem('zch_live_bad', window.ZCH_LIVE); } catch (er) {} location.reload(); return false; }   // (the website's build would not load here: play the built-in copy)
        if (status) status.textContent = `Could not load ${list[i]} — check that the game server is running, then reload.`; return false;
      }
      // C5: a skipped optional file (the Zenonia 2 prototype, off)
      if (src === null) continue;
      const s = document.createElement('script');
      s.textContent = src + `\n//# sourceURL=${list[i]}`;
      JOBS.on = true; document.body.appendChild(s); JOBS.on = false;
      if (JOBS.q.length) { await runJobs(); ranAt = performance.now(); }
    }
    return true;
  }
  // C2 (2026-11-27): RELEASE BUILDS ONLY (window.ZCH_BUILD set). tools/build_release.py fills BUNDLES (tools/zch_bundle.py):
  // the files above joined, in the same order, into a few files under js/bundle/ wherever joining can't change how they run.
  // Each one is fetched as before (stall retries, the loading bar), then run as a real <script src> at the same address, so the
  // browser takes it from its cache and can keep its compiled code between visits. A bundle that throws while it runs is
  // the one thing the build can't check: this build is then marked (zch_nobundle) and reloaded, and it loads file by file
  // on this device from then on. A bundle that won't download: its files and the rest load file by file. ?nobundle turns it off.
  // On this PC (no build id) nothing changes: BUNDLES is null here.
  const BUNDLES = [{"src":"js/bundle/zch_01.js","files":["assets/data.js","assets/items2.js","assets/card_frames.js","assets/chef_body.js","assets/archer_body.js","assets/regret_body.js","assets/blade_body.js","assets/custom_banks.js","assets/cave_arch.js","assets/extra_npcs.js","assets/extra_npcs2.js","assets/raid_bosses.js","assets/raid_bosses2.js","assets/traps.js","assets/objects2.js","assets/vehicles8.js","assets/home_art.js","assets/spell_fx.js","assets/spellcraft.js","assets/kiblast.js","assets/hollow_fx.js","assets/level_fx.js","assets/holy_runes.js","assets/ring_glow.js","assets/extra_fx.js"]},{"src":"js/bundle/zch_02.js","files":["js/i18n.js","js/core.js","js/savepack.js","js/objects2.js","js/sfx.js"]},{"src":"js/bundle/zch_03.js","files":["js/defs.js","js/folk.js","js/style.js","js/effects.js","js/combat.js"]},{"src":"js/bundle/zch_04.js","files":["js/worldgen.js","js/beachmap.js","js/world.js"]},{"src":"js/bundle/zch_05.js","files":["js/wildsdaily.js","js/townair.js"]},{"src":"js/plateaus.js","files":["js/plateaus.js"]},{"src":"js/townterrace.js","files":["js/townterrace.js"]},{"src":"js/fieldpatches.js","files":["js/fieldpatches.js"]},{"src":"js/bundle/zch_09.js","files":["js/villagegrass.js","js/hearth088.js","js/frostroad.js"]},{"src":"js/cliffshapes.js","files":["js/cliffshapes.js"]},{"src":"js/openplaces.js","files":["js/openplaces.js"]},{"src":"js/zoneshapes.js","files":["js/zoneshapes.js"]},{"src":"js/bundle/zch_13.js","files":["js/props.js","js/caves.js","js/rifts.js","js/journey.js"]},{"src":"js/bundle/zch_14.js","files":["js/daynight.js","js/events.js","js/dining.js","js/pet.js","js/wanderers.js","js/story.js"]},{"src":"js/bundle/zch_15.js","files":["js/rent.js","js/titles.js","js/safepoints.js","js/dojo.js","js/towns.js","js/mimic.js","js/sideareas.js","js/ki.js","js/houses.js","js/ui.js","js/heroparts.js","js/charmake.js"]},{"src":"js/bundle/zch_16.js","files":["js/heropartner.js","js/partnerstyle.js","js/weaponlook.js"]},{"src":"js/bundle/zch_17.js","files":["js/inventory.js","js/invscene.js","js/loadouts.js","js/deckplus.js","js/charsheet.js","js/invextras.js","js/layers.js","js/guard.js","js/foeguard.js","js/foecharge.js","js/foeroles.js","js/combopay.js","js/riposte.js"]},{"src":"js/elemreact.js","files":["js/elemreact.js"]},{"src":"js/bundle/zch_19.js","files":["js/dmgfont.js","js/hitfeel.js"]},{"src":"js/bundle/zch_20.js","files":["js/elemweak.js","js/flawless.js","js/breather.js","js/foewindup.js","js/statustimer.js","js/laststretch.js","js/lootsweep.js","js/rally.js","js/foeturns.js","js/calmfoes.js","js/combattitles.js","js/foeelite.js","js/cards.js"]},{"src":"js/bundle/zch_21.js","files":["js/hud.js","js/combotimer.js","js/cardchain.js","js/ecnegun.js","js/reacthint.js","js/aimmark.js","js/gacha.js","js/quests.js"]},{"src":"js/tips.js","files":["js/tips.js"]},{"src":"js/bundle/zch_23.js","files":["js/pvp.js","js/training.js","js/trainreact.js","js/buffbar.js","js/dev.js","js/storybeats.js","js/layerscene.js","js/chapters.js","js/daily.js","js/bosses.js","js/shadowself.js"]},{"src":"js/bundle/zch_24.js","files":["js/trials.js","js/landmarks.js","js/townlife.js","js/chi.js","js/wellquest.js","js/sidequests.js","js/kibomb.js","js/pachinko.js","js/casino.js","js/cabinet.js","js/questmark.js","js/home.js","js/cardstore.js","js/rainyday.js","js/shop.js","js/season.js","js/tower.js","js/collection.js","js/sites.js","js/animals.js","js/nodes.js"]},{"src":"js/bundle/zch_25.js","files":["js/farmyard.js","js/farmrow.js","js/craft.js","js/folkday.js","js/curios.js","js/farmboard.js"]},{"src":"js/bundle/zch_26.js","files":["js/farmplus.js","js/relichall.js","js/bondcards.js","js/deckcircuit.js","js/evilgate.js","js/layerswords.js","js/durability.js","js/raidcards.js","js/raids.js","js/hollowsoul.js","js/thankyou.js","js/tentfolk.js","js/homelife.js","js/gamelog.js","js/skillforms.js","js/arcana2.js","js/bgm.js","js/vehicles.js","js/coop.js","js/net.js"]},{"src":"js/bundle/zch_27.js","files":["js/netlink.js","js/nettrade.js","js/netduel.js","js/netparty.js","js/netboss.js","js/netquest.js","js/netfarm.js","js/netdungeon.js","js/netpets.js","js/netplay.js","js/netsocial.js","js/netsfx.js","js/netsidekick.js","js/main.js","js/extrafx.js","js/lvslot.js","js/arcana2gift.js"]},{"src":"js/bundle/zch_28.js","files":["js/unlocks.js","js/settings.js"]},{"src":"js/bundle/zch_29.js","files":["js/touch.js","js/gamepad.js","js/savearchive.js","js/book.js","js/arcanabook.js","js/followfix.js"]},{"src":"js/bundle/zch_30.js","files":["js/radar.js","js/beltmove.js","js/sessionrecap.js","js/mirror.js","js/lookchat.js","js/cues.js","js/savemark.js","js/pats.js","js/musicrest.js","js/photo.js","js/bedtime.js","js/diary.js","js/dojolesson.js","js/journal.js","js/ascension.js","js/weeklyraid.js","js/twilight.js","js/altar.js","js/starmoon.js","js/regretveil.js","js/bladesurge.js","js/levelmarks.js"]},{"src":"js/bundle/zch_31.js","files":["js/rockcaves.js","js/origcaves.js","js/cavetraps.js","js/cavemap.js","js/cavehazards.js","js/desert.js","js/vehsound.js","js/phonetype.js","js/savefile.js","js/credits.js","js/staticmode.js","js/appupdate.js","js/cloudsave.js","js/feedback.js","js/playcount.js","js/fpsmeter.js","js/deckcursor.js","js/bigsummon.js","js/travelpoints.js","js/goddess.js","js/roadfolk.js","js/wildfinds.js","js/fusionguide.js","js/bondpick.js","js/tidyworld.js","js/wildswalk.js","js/goddesstown.js","js/butcher.js","js/towngates.js","js/z2tint.js","js/fieldgrass.js","js/morecards.js","js/market.js","js/marketcheck.js","js/cavepath.js","js/foodcards.js","js/cavetreasure.js","js/dungeoncontents.js","js/rankladder.js","js/housevisitors.js","js/mail.js","js/thankyoukind.js","js/soulawaken.js","js/soulengrave.js","js/echohall.js","js/booksouls.js","js/levelsell.js","js/soulframes.js","js/levelcards.js","js/levelcast.js","js/bossreach.js","js/housemail.js"]},{"src":"js/bundle/zch_32.js","files":["js/appbridge.js","js/heart.js","js/calmpop.js","js/lvmail.js","js/rank.js","js/homecoming.js","js/booktech.js","js/loadhero.js","js/titlecircle.js","js/touchkeys.js","js/devguard.js","js/perfmemo.js","js/perflight.js","js/hudbake.js"]},{"src":"js/invasion.js","files":["js/invasion.js"]},{"src":"js/invgate.js","files":["js/invgate.js"]},{"src":"js/bundle/zch_35.js","files":["js/invmore.js","js/invmore2.js","js/endgaterows.js","js/statsmemo.js","js/cardsearch.js","js/partnermemory.js","js/saveslots.js","js/daytoday.js","js/waitchip.js","js/luxhome.js","js/wildfish.js","js/desertguard.js","js/zscreens.js","js/ztownspots.js","js/journalhub.js","js/winterhearth.js"]},{"src":"js/bundle/zch_36.js","files":["js/lanternnight.js","js/hatgifts.js","js/momentletters.js","js/bedstory.js","js/firstgoals.js","js/firstday.js"]},{"src":"js/bundle/zch_37.js","files":["js/beachstart.js","js/firstwow.js","js/comeback.js","js/retention.js"]},{"src":"js/bundle/zch_38.js","files":["js/eventbanner.js","js/gameevents.js","js/playtestfix.js","js/zonemood.js","js/talkcircuit.js","js/lagreport.js","js/funnel.js","js/calmstart.js","js/touchwords.js","js/phonefit.js","js/autosell.js"]},{"src":"js/bundle/zch_39.js","files":["js/confirmask.js","js/navrepeat.js","js/homeroad.js","js/goddessvisit.js","js/goddessmail.js","js/changelog.js","js/phonepills.js","js/puzzle.js","js/riftguard.js","js/langpick.js","js/invcards.js","js/regression.js","js/goldspark.js","js/goldcards.js","js/lvreveal.js"]},{"src":"js/lvbalance.js","files":["js/lvbalance.js"]},{"src":"js/cardfoil.js","files":["js/cardfoil.js"]},{"src":"js/bundle/zch_42.js","files":["js/layerfinisher.js","js/onemanarmy.js","js/kipick.js","js/onlineraid.js","js/raidtrader.js","js/castlight.js"]},{"src":"js/raidhub.js","files":["js/raidhub.js"]},{"src":"js/bundle/zch_44.js","files":["js/pearl.js","js/layerart.js","js/msgfeed.js","js/lagfix_xf.js","js/lagfix_cd.js","js/hubtapguard.js","js/advcard.js","js/debuffs.js","js/stardebuffs.js","js/orscream.js","js/martialgod.js","js/omegabrain.js","js/orshield.js","js/netcare.js"]},{"src":"js/bundle/zch_45.js","files":["js/netfeel.js","js/nethand.js","js/netpack.js"]},{"src":"js/bundle/zch_46.js","files":["js/netlight.js","js/dimfarm.js","js/omegaranked.js","js/smartrival.js","js/quality.js","js/curselight.js","js/trackfold.js","js/onechance.js","js/rewardcards.js","js/constellation.js","js/raidlevel.js","js/guardsign.js","js/shardshop.js","js/farmskills.js","js/sidewild.js","js/sidepaths.js","js/stay.js","js/trip.js","js/slotstrip.js","js/evening.js","js/hunt.js","js/cozy.js","js/tales.js","js/slotplus.js","js/visit.js","js/crowd.js","js/worlddmg.js","js/early.js","js/travelfast.js","js/layerwarm.js","js/rankseason.js","js/lockon.js","js/fxlimit.js","js/locks.js","js/lastspot.js","js/farmhush.js"]},{"src":"js/zspark.js","files":["js/zspark.js"]},{"src":"js/bundle/zch_48.js","files":["js/kispark.js","js/goldcast.js","js/layerslash.js","js/omegachain.js","js/towermix.js","js/abyss.js","js/abyssseason.js","js/abysstrail.js"]},{"src":"js/bundle/zch_49.js","files":["js/abysspath.js","js/towerfit.js","js/towermenu.js","js/towerroad.js","js/towermarket.js","js/rankjoin.js","js/pixfont.js","js/softworld.js"]}];
  async function runBundles() {
    // (LIST2 item 18: in a release build every bundle downloads at once; only a build-less run waits for the first alone)
    const firstB = getBytes(BUNDLES[0].src); if (!window.ZCH_BUILD) await firstB.catch(() => {});
    const got = BUNDLES.map((b, i) => !i ? firstB : getBytes(b.src));
    for (const p of got) p.catch(() => {});
    window.ASSET_PACK = await pack;
    const rest = i => [].concat(...BUNDLES.slice(i).map(b => b.files));
    for (let i = 0; i < BUNDLES.length; i++) {
      const b = BUNDLES[i]; let bytes;
      try { bytes = await got[i]; } catch (e) { return runFiles(rest(i)); }
      const r = await runOne(b, bytes);
      // (a bundle of one file ran inline with JOBS.on: its steps run now, before the next bundle)
      if (JOBS.q.length) await runJobs();
      if (r === 'threw') {
        let marked = false;
        try { localStorage.setItem('zch_nobundle', String(window.ZCH_BUILD)); marked = localStorage.getItem('zch_nobundle') === String(window.ZCH_BUILD); } catch (e) {}
        if (marked) { location.reload(); return false; }
      }
    }
    return true;
  }
  // one bundle: a single file (a bundle of one) runs as its own text, exactly like the development path
  function runOne(b, bytes) {
    return new Promise(done => {
      const url = b.src, text = () => new TextDecoder('utf-8').decode(bytes);
      let threw = 0, fin = false, inl = false, tm = 0;
      // (an error with no file name counts too: the website's bundles in the app come from another site, whose errors are unnamed)
      const onErr = e => { if (inl || !e || !e.filename || e.filename.indexOf(url) >= 0) threw++; };
      const end = () => { if (fin) return; fin = true; clearTimeout(tm); removeEventListener('error', onErr); done(threw ? 'threw' : 'ok'); };
      const inline = () => {
        if (fin) return;
        const s = document.createElement('script'); s.textContent = text() + `\n//# sourceURL=${url}`;
        inl = true; JOBS.on = b.files.length < 2; document.body.appendChild(s); JOBS.on = false; inl = false; end();
      };
      addEventListener('error', onErr);
      // (fetched on a retry, which skipped the cache: run the bytes that arrived rather than ask the server again)
      if (b.files.length < 2) { removeEventListener('error', onErr); inline(); return; }
      if (GOT[url] !== 0) { inline(); return; }
      const ran = () => !!(window.ZCH_BRUN && window.ZCH_BRUN[url]);
      const s = document.createElement('script');
      s.onload = end;
      s.onerror = () => { if (ran()) end(); else inline(); };
      // (if the cached copy stalls, the bytes already here are run instead; a bundle that has started is left to finish)
      tm = setTimeout(() => { if (!ran()) { s.onload = s.onerror = null; inline(); } }, 20000);
      s.src = `${url}?v=${v}`;
      document.body.appendChild(s);
    });
  }
  let useB = !!(BUNDLES && BUNDLES.length && window.ZCH_BUILD) && !/[?&]nobundle/.test(location.search);
  try { if (useB && localStorage.getItem('zch_nobundle') === String(window.ZCH_BUILD)) useB = false; } catch (e) {}
  // (2026-11-27: core.js preloadAll waits for this before the world is built, so every script, bundled or not, has run first)
  let allRunDone; window.zchAllRun = new Promise(r => { allRunDone = r; });
  const allRan = await (useB ? runBundles() : runFiles(FILES)); allRunDone();
  if (!allRan) return;
  if (window.ZCH_LIVE) {
    const t0 = Date.now(), giveUp = () => { try { localStorage.setItem('zch_live_bad', window.ZCH_LIVE); } catch (e) {} location.reload(); };
    const watch = setInterval(() => {
      if (!document.getElementById('load')) { clearInterval(watch); removeEventListener('error', liveOnErr); removeEventListener('unhandledrejection', liveOnErr); return; }   // the title is up: it works
      const age = Date.now() - t0;
      if (!window.GAME || (liveErr.n && age > 20000) || age > 90000) { clearInterval(watch); giveUp(); }
    }, 1000);
  }
  // (the images load next: preloadAll, core.js, counts them here and clears this message)
})();
