'use strict';
// MUSIC: the original games' own tracks (assets/bgm), looping seamlessly and crossfading as you cross into another zone or town.
// It runs through the sound effects' master volume (sfx.js), so 0 mutes it too. Which track goes where is the table below: the
// tracks were matched to the zones by how they measure (key, brightness, pace), so swapping one is a one-word change.
const BGM = {
  vol: 0.5, fade: 1.2, fadeFirst: 0.35, retry: 10000,
  tracks: { verdant: 'assets/bgm/verdant.ogg', twilight: 'assets/bgm/twilight.ogg', ember: 'assets/bgm/ember.ogg', frozen: 'assets/bgm/frozen.ogg', town: 'assets/bgm/town.ogg', home: 'assets/bgm/home.ogg' },
  zones: ['verdant', 'twilight', 'ember', 'frozen'],
  buf: {}, failed: {}, cur: null, now: null, gen: 0,
};
function bgmWant(w) {
  if (!w.overworld || !w.player) return BGM.cur;   // indoors, or down a rift: what was playing carries on
  const R = regionAt(w.player.x);
  if (!R || R.zone < 0 || inTown(w.player.x)) return R && R.key === 'town' ? 'home' : 'town';
  return BGM.zones[R.zone] || BGM.cur;
}
function bgmLoad(A, key) {
  return BGM.buf[key] || (BGM.buf[key] = fetch(BGM.tracks[key]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => A.ac.decodeAudioData(b)));
}
// CHILL TONE (2026-12-03, the user: "lower the music base volume more, make it blend with a chill vibe, it's too high tone").
// Every track now plays through one soft chain before the master: the bright top is shelved down and rolled off (BGM_TONE.shelf,
// .cut), a touch of warmth is kept low down, and the tracks play a little slower (BGM_TONE.rate), which also lowers them about a
// semitone. The chain is made once per sound context and shared by the crossfading tracks.
const BGM_TONE = { rate: 0.94, shelfHz: 1800, shelf: -7, cutHz: 3200, cutQ: 0.6, warmHz: 220, warm: 2 };
function bgmBus(A) {
  if (BGM.bus && BGM.busAc === A.ac) return BGM.bus;
  const ac = A.ac, hs = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), ls = ac.createBiquadFilter();
  hs.type = 'highshelf'; hs.frequency.value = BGM_TONE.shelfHz; hs.gain.value = BGM_TONE.shelf;
  lp.type = 'lowpass'; lp.frequency.value = BGM_TONE.cutHz; lp.Q.value = BGM_TONE.cutQ;
  ls.type = 'lowshelf'; ls.frequency.value = BGM_TONE.warmHz; ls.gain.value = BGM_TONE.warm;
  hs.connect(lp); lp.connect(ls); ls.connect(A.main || A.master);
  BGM.busAc = ac; return (BGM.bus = hs);
}
function bgmStart(A, key, buf) {
  const old = BGM.now, t = A.ac.currentTime, g = A.ac.createGain(), s = A.ac.createBufferSource();
  const fade = old ? BGM.fade : BGM.fadeFirst;   // (the first track of a sitting comes in quickly, not over a long fade)
  s.buffer = buf; s.loop = true; s.playbackRate.value = BGM_TONE.rate; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(BGM.vol, t + fade); s.connect(g); g.connect(bgmBus(A)); s.start();   // (J2: the true master, so EFFECTS VOLUME leaves the music alone)
  if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0.0001, t + BGM.fade); old.s.stop(t + BGM.fade + 0.05); }
  BGM.now = { key, s, g };
}
// each world frame (main.js)
function bgmTick(w) {
  const A = SFX.audio(); if (!A) return;
  const key = bgmWant(w); if (!key || key === BGM.cur || performance.now() < (BGM.failed[key] || 0)) return;
  BGM.cur = key; const gen = ++BGM.gen;
  bgmLoad(A, key).then(buf => { if (gen === BGM.gen) bgmStart(A, key, buf); }).catch(() => { delete BGM.buf[key]; BGM.failed[key] = performance.now() + BGM.retry; if (gen === BGM.gen) BGM.cur = BGM.now ? BGM.now.key : null; });
}

// MUSIC READY BEFORE YOU ARRIVE (2026-11-27, the user: "starting the game starts with silence and slowly gets up to normal
// level"). The tracks used to be fetched and decoded only when you first stepped into the world, so the first seconds were
// silent while they loaded, then the track faded in. Now every track is fetched and decoded in the background as soon as the
// sound is running (on the title or the hub), the home and town music first, so the first music of a sitting starts at once
// and comes in over BGM.fadeFirst (0.35 s).
(function bgmPreload() {
  const A = typeof SFX !== 'undefined' && SFX.audio(); if (!A) { setTimeout(bgmPreload, 400); return; }
  const order = ['home', 'town', ...BGM.zones]; let i = 0;
  const next = () => { if (i >= order.length) return; const k = order[i++]; bgmLoad(A, k).catch(() => { delete BGM.buf[k]; }).finally(next); };
  next();
})();
