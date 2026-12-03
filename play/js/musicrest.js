'use strict';
// MUSIC NOW AND THEN (2026-11-27, the user: "the music gets a bit annoying, non-stop playing"; they said BUILD IT to: quiet breaks,
// music starting fresh on a new area, a MUSIC STYLE setting, a little softer, a dip in menus, and soft nature sounds in the quiet).
// The tracks are 15-25 s loops (assets/bgm), so one area used to play the same phrase about 30 times in ten minutes.
//   NOW AND THEN (the default)  a track plays for about a minute (MREST.play), fades out over a few seconds, then a quiet stretch of
//                 1-3 minutes (MREST.quiet) before it fades back in. Walking into another zone or town starts its music at once.
//   ALWAYS        as before.            OFF        no music, just the world's sounds.
// The music is driven through settings.js's own volume (SET_BASE.music, applied by setApplySound), so the campfire's softer
// music (pats.js MUSIC_DUCK) still works on top. In the quiet (and with music OFF) a very soft bed of nature sounds plays
// through the master volume: a breeze, birds in the green lands and towns, crackles in the ember lands, colder wind in the frost.
const MREST = { play: [50, 80], quiet: [30, 60], tau: 1.6, tauIn: 3.2, base: BGM.vol * 0.55, menu: 0.6, amb: 0.05,
  styles: ['now', 'always', 'off'], names: { now: 'Now and then', always: 'Always', off: 'Off' } };
if (!MREST.styles.includes(SET.musicStyle)) SET.musicStyle = 'now';
{ const at = SET_ROWS.findIndex(R => R.id === 'music');
  SET_ROWS.splice(at + 1, 0, { id: 'musicStyle', name: 'MUSIC STYLE', steps: MREST.styles, label: v => MREST.names[v] || MREST.names.now }); }
const MRS = { key: null, phase: 'play', until: 0, f: 1, last: 0, amb: null, ambF: 0, chirpAt: 0 };
const mrestRand = ([a, b]) => (a + Math.random() * (b - a)) * 1000;
function mrestTick() {
  requestAnimationFrame(mrestTick);
  const now = performance.now(), dt = Math.min(0.25, (now - (MRS.last || now)) / 1000); MRS.last = now;
  const style = SET.musicStyle || 'now', key = BGM.cur;
  if (key !== MRS.key) { MRS.key = key; MRS.phase = 'play'; MRS.until = now + mrestRand(MREST.play); }   // a new area: its music, fresh
  if (style === 'now' && key) {
    if (MRS.phase === 'play' && now > MRS.until) { MRS.phase = 'quiet'; MRS.until = now + mrestRand(MREST.quiet); }
    else if (MRS.phase === 'quiet' && now > MRS.until) { MRS.phase = 'play'; MRS.until = now + mrestRand(MREST.play); }
  }
  const g = window.GAME, menu = g && g.menu && g.scene !== 'title' ? MREST.menu : 1;
  const target = style === 'off' ? 0 : style === 'always' ? 1 : MRS.phase === 'play' ? 1 : 0;
  MRS.f += (target - MRS.f) * Math.min(1, dt / (target > MRS.f ? MREST.tauIn : MREST.tau));   // (it eases back in slowly, about 8 s; the user 2026-11-27: "should ease into starting the music again")
  const want = MREST.base * Math.max(0.0001, MRS.f) * menu;
  if (Math.abs(SET_BASE.music - want) > 0.0005) { SET_BASE.music = want; if (typeof setApplySound === 'function') setApplySound(); }
  mrestAmbient(now, dt, g, 1 - MRS.f);
}
// THE QUIET'S SOUNDS: a looping soft noise through a filter (wind), plus a few small sounds now and then by the zone
function mrestAmbient(now, dt, g, q) {
  const A = typeof SFX !== 'undefined' && SFX.audio(); if (!A) return;
  const w = g && g.world, inWorld = g && g.scene === 'world' && w && w.overworld && !g.menu, zone = MRS.key;
  const want = inWorld ? MREST.amb * q : 0;
  if (!MRS.amb && want > 0.002) {
    const ac = A.ac, len = ac.sampleRate * 4, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 4; }   // (a soft brown noise)
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; gn.gain.value = 0.0001;
    s.connect(f); f.connect(gn); gn.connect(A.master); s.start(); MRS.amb = { s, f, gn };
  }
  if (!MRS.amb) return;
  MRS.ambF += (want - MRS.ambF) * Math.min(1, dt / 2);
  const t = A.ac.currentTime, sway = 0.75 + 0.25 * Math.sin(now / 5200) * Math.sin(now / 3100);
  MRS.amb.gn.gain.setTargetAtTime(Math.max(0.0001, MRS.ambF * sway), t, 0.3);
  MRS.amb.f.frequency.setTargetAtTime(zone === 'frozen' ? 900 : zone === 'ember' ? 380 : 520, t, 1);
  if (MRS.ambF > 0.01 && now > MRS.chirpAt) {
    MRS.chirpAt = now + 1800 + Math.random() * 5200;
    if (zone === 'ember') mrestCrackle(A, MRS.ambF); else if (zone !== 'frozen' && zone !== 'twilight') mrestChirp(A, MRS.ambF);
  }
}
function mrestChirp(A, lv) {   // a small bird: two or three quick rising notes, very soft
  const ac = A.ac, t0 = ac.currentTime, base = 2400 + Math.random() * 1400, n = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const o = ac.createOscillator(), gn = ac.createGain(), t = t0 + i * 0.11; o.type = 'sine';
    o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.07);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(lv * 0.5, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(gn); gn.connect(A.master); o.start(t); o.stop(t + 0.1);
  }
}
function mrestCrackle(A, lv) {   // embers: a few tiny pops
  const ac = A.ac, t0 = ac.currentTime;
  for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) {
    const len = Math.floor(ac.sampleRate * 0.012), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * (1 - j / len);
    const s = ac.createBufferSource(), gn = ac.createGain(), t = t0 + Math.random() * 0.6; s.buffer = buf; gn.gain.value = lv * 0.8;
    s.connect(gn); gn.connect(A.master); s.start(t);
  }
}
requestAnimationFrame(mrestTick);
