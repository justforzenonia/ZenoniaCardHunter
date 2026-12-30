'use strict';
// Synthesized sound effects (Web Audio, no files): sword swings, meaty hits, crits, blocks/parries, kills, dashes,
// spell casts and pickups. Audio starts after the first key press or click (browser rule). 0 toggles mute.
const SFX = (() => {
  // J2 EFFECTS VOLUME (2026-11-27): main = the true master (VOLUME, the 0 mute); fx = the sound-effects bus under it, which
  // every effect connects to (SETTINGS > EFFECTS VOLUME sets its gain). Music (bgm.js) goes to main, so it is not touched by it.
  let ac = null, main = null, master = null, noiseBuf = null, muted = false, last = {};
  try { muted = localStorage.getItem('zch_mute') === '1'; } catch (e) {}
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    main = ac.createGain(); main.gain.value = muted ? 0 : 0.5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    main.connect(comp); comp.connect(ac.destination);
    // J2: the effects bus (named master inside, so every effect below and every A.master outside goes through it)
    master = ac.createGain(); master.gain.value = typeof SET !== 'undefined' && SET.fxVol != null ? SET.fxVol : 1; master.connect(main);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadWavs();
  }
  // THE ORIGINAL GAMES' FIGHT SOUNDS (2026-12-25, the user: "the games original attack and hit" sounds, "because the game currently
  // sounds hollow"). assets/sfx, made by tools/build_sfx.py: swings, hits, the critical and the blow a monster lands are Zenonia 1's,
  // the gun, magic and heavy finishing blow Zenonia 2's, each used where the original program uses it. Until they have loaded
  // (or if one can't), the made-up sounds below play as before, so a fight is never silent. Old file: _scrapped/2026-12-25_original_sfx.
  const WAVS = ['swing1', 'swing2', 'swing3', 'hit1', 'hit2', 'hit3', 'crit', 'hurt', 'heavy', 'gun', 'gunbig', 'cast', 'castbig', 'magic'], wav = {}, live = [];
  let heavyAt = 0;
  function loadWavs() {
    for (const n of WAVS) fetch('assets/sfx/' + n + '.wav').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { wav[n] = b; }).catch(() => {});
  }
  // plays one, softer the more are still ringing; at most 7 ring at once (the oldest fades out), so hitting a crowd stays clear. false = not loaded: use the old sound
  function play(n, vol, vary = 0.03, rate = 1) {
    if (!wav[n]) return false;
    const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = wav[n]; s.playbackRate.value = rate * rand(1 - vary, 1 + vary); g.gain.value = vol / (1 + 0.16 * live.length); s.connect(g); g.connect(master); s.start(t);
    const v = { s, g }; live.push(v); s.onended = () => { const i = live.indexOf(v); if (i >= 0) live.splice(i, 1); };
    if (live.length > 7) { const o = live.shift(); o.g.gain.setTargetAtTime(0, t, 0.015); o.s.stop(t + 0.08); }
    return true;
  }
  addEventListener('keydown', e => { init(); if (e.code === 'Digit0' && !e.repeat && !(window.GAME && GAME.menu && GAME.menu.type === 'custom')) toggle(); });
  addEventListener('pointerdown', init);
  function toggle() {
    muted = !muted;
    try { localStorage.setItem('zch_mute', muted ? '1' : '0'); } catch (e) {}
    if (main) main.gain.value = muted ? 0 : 0.5;
    if (window.GAME) GAME.toast(muted ? 'Sound off (0)' : 'Sound on (0)', '#c9c1a8');
  }
  const ok = (key, gap) => {   // rate limit so a crowd of hits doesn't turn into noise
    if (!ac || muted) return false;
    const t = performance.now(); if (t - (last[key] || 0) < gap) return false;
    last[key] = t; return true;
  };
  // one music-box phrase (see the story card sounds below)
  function box(notes, step = 0.17, peak = 0.055, ring = 0.95) {
    const t0 = ac.currentTime + 0.01;
    notes.forEach((f, i) => {
      const t = t0 + i * step, lp = ac.createBiquadFilter(), g = ac.createGain();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.Q.setValueAtTime(0.4, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * (i === notes.length - 1 ? 1 : 0.85), t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      lp.connect(g); g.connect(master);
      for (const [mul, amp] of [[1, 1], [2, 0.18]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * mul, t); og.gain.setValueAtTime(amp, t); o.connect(og); og.connect(lp); o.start(t); o.stop(t + ring + 0.05); }
    });
  }
  // building blocks
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function noise(dur, type, f0, f1, peak, q = 1, delay = 0) {
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.playbackRate.value = rand(0.9, 1.1);
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.004, peak, dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function tone(type, f0, f1, dur, peak, delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.003, peak, dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  // THE SUMMON MACHINE'S MUSIC BOX (2026-12-05, the user: "the slot sound effect sounds flat with no soul", picked option A
  // "Music box cabinet" from a listening page, then "A, BUILD IT"). The old square-wave beeps are in
  // _scrapped/sfx.js.before_musicbox_slot_2026-12-05. These helpers add what they lacked: a small room echo, stereo, bell
  // notes with soft overtones and a held pad. Times are seconds from now, like tone() and noise().
  let room = null;
  // a soft generated room (a 1.8 s tail of darkening noise), made once on first use and fed into the effects bus
  function roomIn() {
    if (room) return room;
    const len = Math.floor(ac.sampleRate * 1.8), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.4 * k); d[i] = lp * Math.pow(1 - k, 2.6); } }
    const conv = ac.createConvolver(); conv.buffer = ir; room = ac.createGain(); room.connect(conv); conv.connect(master);
    return room;
  }
  // where a sound goes: pan -1 (left) .. 1 (right), verb = how much of it also rings in the room
  function bus(pan, verb) {
    const g = ac.createGain();
    let to = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); to = p; }
    to.connect(master);
    if (verb > 0) { const s = ac.createGain(); s.gain.value = verb; to.connect(s); s.connect(roomIn()); }
    return g;
  }
  // a music-box bell: sines (ratio, amp) that ring out, softened by a low-pass
  function bell(f, delay, peak, ring, pan = 0, verb = 0.35, parts = [[1, 1], [2, 0.22], [3, 0.06]]) {
    const t = ac.currentTime + 0.01 + delay, lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    lp.connect(g); g.connect(bus(pan, verb));
    for (const [mul, amp] of parts) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.value = f * mul; og.gain.value = amp; o.connect(og); og.connect(lp); o.start(t); o.stop(t + ring + 0.05); }
  }
  // a soft held chord that swells and fades, its filter opening as it goes
  function pad(freqs, delay, dur, peak, type, lp0, lp1, rise) {
    const t = ac.currentTime + 0.01 + delay, lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(lp0, t); lp.frequency.exponentialRampToValueAtTime(lp1, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + dur * rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g); g.connect(bus(0, 0.5));
    for (const f of freqs) for (const det of [-9, 9]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; og.gain.value = 1 / (freqs.length * 2); o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
  }
  // tone() and noise() placed in stereo (the reel stops)
  function tonePan(type, f0, f1, dur, peak, pan) {
    const t = ac.currentTime + 0.01, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.003, peak, dur); o.connect(g); g.connect(bus(pan, 0)); o.start(t); o.stop(t + dur + 0.05);
  }
  function clickPan(pan) {
    const t = ac.currentTime + 0.01, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.03);
    env(g, t, 0.004, 0.12, 0.03); s.connect(f); f.connect(g); g.connect(bus(pan, 0)); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
  }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note to Hz
  const PENTA = [0, 2, 4, 7, 9];                        // C major pentatonic: every note sounds good with every other
  const penta = i => 72 + 12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5];   // step i up from C5
  const REEL_PAN = [-0.55, 0, 0.55];                    // reel 0 left, 1 middle, 2 right
  return {
    // master: the effects bus (cues, chimes, world sounds); main: the true master, for the music (bgm.js) and VOLUME (settings.js)
    audio() { return ac && ac.state === 'running' ? { ac, master, main, fx: master } : null; },
    toggle,
    // blade cutting air (2026-11-30, the user: "Better sounds when attacking/hitting enemy"): a soft airy whoosh sweeping down, a thin
    // bright edge on top, each swing a little different in pitch (one noise sweep before, the same every time)
    swing(heavy) {
      if (!ok('swing', 60)) return;
      if (play(heavy ? 'swing2' : pick(['swing1', 'swing3']), heavy ? 0.4 : 0.34)) return;
      const v = rand(0.9, 1.1);
      noise(heavy ? 0.22 : 0.14, 'bandpass', (heavy ? 2200 : 2900) * v, (heavy ? 420 : 700) * v, heavy ? 0.46 : 0.32, 0.9);
      noise(heavy ? 0.09 : 0.06, 'highpass', 6500 * v, 3200 * v, heavy ? 0.16 : 0.12, 0.7, 0.012);
    },
    // Z SPARK's cuts (2026-12-28, the user: "just be the slashing sound effect dont include the player hit effect voice"): the swings alone,
    // light and quick for each cut, one long heavy swing for Z DAMAGE. Measured: the three swing files hold no voice, hit2 and hit3 do.
    zcut(last) {
      if (!ok(last ? 'zcutl' : 'zcut', 70)) return;
      if (play(last ? 'swing2' : pick(['swing1', 'swing3']), last ? 0.44 : 0.27, last ? 0.02 : 0.09, last ? 0.9 : 1.15)) return;
      const v = rand(0.9, 1.1);
      noise(last ? 0.26 : 0.1, 'bandpass', (last ? 2000 : 3100) * v, (last ? 380 : 800) * v, last ? 0.46 : 0.24, 0.9);
    },
    // KI SPARK's punches (2026-12-29): the start of the original first hit only, before anything in it has a pitch (measured: the first
    // 0.15 s hold none), over a soft low thump; a deeper, longer one for the last fist
    zpunch(last) {
      if (!ok(last ? 'zpunchl' : 'zpunch', 70)) return;
      const v = rand(0.92, 1.08), t = ac.currentTime;
      tone('sine', (last ? 120 : 165) * v, (last ? 38 : 60) * v, last ? 0.3 : 0.1, last ? 0.5 : 0.2);
      if (wav.hit1) { const s = ac.createBufferSource(), g = ac.createGain(), d = last ? 0.15 : 0.09; s.buffer = wav.hit1; s.playbackRate.value = (last ? 0.85 : 1.1) * v; g.gain.setValueAtTime(last ? 0.62 : 0.36, t); g.gain.setTargetAtTime(0.0001, t + d * 0.6, d * 0.2); s.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.05); return; }
      noise(last ? 0.12 : 0.05, 'bandpass', 1300 * v, 360 * v, last ? 0.5 : 0.3, 1.2);
    },
    // a golden enemy steps in (towermix.js): four soft music-box notes
    golden() { if (ok('golden', 1500)) box([659, 784, 988, 1319], 0.15, 0.05, 1.1); },
    // hit (2026-11-30, the same request): a layered, rounder thwack instead of one thump and a hiss. A tiny bright click on contact,
    // a punchy body that drops in pitch, a short woody knock, and a mid-band crunch of the blow itself; every hit varies a little.
    // A critical rings with a soft bell on top (it was a square-wave crack); a launch or a big blow adds a deeper boom. All within
    // the old loudness, through the effects bus (Settings' EFFECTS VOLUME), so the calm bedtime feel stays.
    hit(o = {}) {
      // (2026-11-30, the user: "the hit effect doesnt sound impactful", then BUILD IT: more punch. A sharp crack on contact, a deep
      // body thump that falls a long way and rings longer, a wooden knock and a crunchy mid burst; big blows and criticals add a low
      // kick that you feel. Pitch still varies per hit; the Effects volume in Settings sets it all)
      if (!ok('hit', wav.hit1 ? 45 : 30)) return;
      // (2026-12-26: a soft low thump under the original's own sound, a little deeper for a big blow: hitfeel.js)
      if (wav.hit1 && !o.hurtPlayer) { const d = o.big || o.crit; tone('sine', d ? 110 : 130, 48, d ? 0.22 : 0.15, d ? 0.34 : 0.22); }
      if (o.hurtPlayer ? play('hurt', 0.75) : o.crit ? play('crit', 0.95) : o.magic ? play('magic', 0.7) : o.big ? play('heavy', 0.85) : play(pick(['hit1', 'hit2', 'hit3']), 0.8)) { if (o.big && !o.crit) heavyAt = performance.now(); return; }
      const p = o.hurtPlayer ? 0.7 : 1, v = rand(0.92, 1.08);
      noise(0.022, 'highpass', 4200, 2200, 0.55 * p, 0.8);
      tone('sine', (o.big ? 130 : 165) * v, (o.big ? 34 : 44) * v, o.big ? 0.28 : 0.17, 1.0 * p);
      tone('square', 230 * v, 70 * v, 0.05, 0.12 * p, 0.002);
      tone('triangle', 480 * v, 240 * v, 0.06, 0.26 * p, 0.004);
      noise(o.big ? 0.14 : 0.09, 'bandpass', 1300 * v, 360 * v, 0.75 * p, 1.2, 0.003);
      if (o.big || o.crit) { tone('sine', 85, 30, 0.3, 0.9 * p, 0.006); noise(0.2, 'lowpass', 700, 90, 0.5 * p, 0.8, 0.01); }
      if (o.crit) { noise(0.04, 'highpass', 6500, 3500, 0.5); tone('sine', 1568, 1560, 0.3, 0.12, 0.014); tone('sine', 2349, 2340, 0.22, 0.06, 0.022); }
      if (o.magic) { tone('triangle', 660, 1320, 0.12, 0.16, 0.01); tone('sine', 1320, 1980, 0.16, 0.06, 0.03); }
    },
    block() { if (!ok('block', 50)) return; tone('triangle', 920, 860, 0.18, 0.4); tone('triangle', 1390, 1300, 0.14, 0.25); noise(0.05, 'highpass', 4000, 2000, 0.4); },
    parry() { if (!ok('parry', 50)) return; tone('triangle', 1300, 1250, 0.35, 0.45); tone('sine', 2600, 2500, 0.25, 0.25); noise(0.08, 'highpass', 7000, 3000, 0.5); },
    // the guard (guard.js): a shield cracking apart; a bubble bursting outward; a boss's growl winding up; its blow landing; poise
    guardBreak() { if (!ok('guardBreak', 300)) return; noise(0.12, 'highpass', 6000, 1800, 0.7); tone('square', 1100, 300, 0.18, 0.22); for (let i = 0; i < 4; i++) tone('triangle', 2000 - i * 300, 1800 - i * 300, 0.05, 0.1, 0.05 + i * 0.05); },
    burst() { if (!ok('burst', 200)) return; tone('sine', 260, 60, 0.3, 0.7); noise(0.28, 'bandpass', 600, 4000, 0.5, 0.8); tone('triangle', 880, 1760, 0.2, 0.18, 0.03); },
    crushWarn() { if (!ok('crushWarn', 500)) return; tone('sawtooth', 70, 140, 0.8, 0.35); noise(0.8, 'lowpass', 300, 1200, 0.3, 1.5); },
    crush() { if (!ok('crush', 200)) return; tone('sine', 90, 25, 0.5, 1); noise(0.4, 'lowpass', 2000, 80, 0.8, 0.6); noise(0.08, 'highpass', 5000, 2000, 0.5); },
    steady() { if (!ok('steady', 500)) return; tone('triangle', 660, 660, 0.12, 0.2); tone('triangle', 990, 990, 0.2, 0.18, 0.08); },
    // the story cards (each its own phrase, so none is mistaken for a fight or a pickup) (unlocks.js, sessionrecap.js) chime like the hunting alerts (cues.js): soft music-box notes, a sine with a
    // faint octave, warm low-pass, 30 ms rise and a long fade, C-major pentatonic between G4 and A5. Never a beep, even TRY AGAIN.
    unlock() { if (ok('unlock', 400)) box([523, 659, 784, 880]); },   // a gentle rising arpeggio: something new opened
    notice() { if (ok('notice', 400)) box([523, 659]); },             // two notes up: a goal or welcome card
    retry() { if (ok('retry', 400)) box([659, 587, 523]); },          // settling home, resolved: it's fine, try again
    photo() { if (ok('photo', 300)) box([880, 659], 0.07, 0.045, 0.6); },   // a little two-note shutter (photo.js)
    carIn() { if (ok('car', 300)) box([392, 587], 0.11, 0.045, 0.7); },    // getting in: G4 up to D5 (vehsound.js)
    carOut() { if (ok('car', 300)) box([587, 392], 0.11, 0.04, 0.7); },   // getting out: settling back down
    horn() { if (ok('horn', 450)) box([659, 659], 0.13, 0.04, 0.45); },   // the car horn: a soft toot-toot, two short E5s (vehsound.js)
    // (2026-12-20, farm idea 2) a whole row of crops is ripe: a soft three-note music-box rise (home.js ripeTick)
    ripeRow() { if (ok('ripeRow', 1500)) box([587, 740, 880], 0.15, 0.04, 0.9); },
    // (the killing blow: the original's heavy finishing blow under the hit, unless that is what just landed)
    kill() { if (!ok('kill', 60)) return; if (wav.heavy) { if (performance.now() - heavyAt > 60) play('heavy', 0.55); return; } tone('sine', 120, 35, 0.35, 0.9); noise(0.3, 'lowpass', 1800, 120, 0.6, 0.7); tone('triangle', 880, 1760, 0.12, 0.15, 0.08); },
    dash() { if (!ok('dash', 80)) return; noise(0.18, 'bandpass', 900, 3200, 0.4, 0.9); },
    bow(big) { if (!ok('bow', 60)) return; tone('triangle', big ? 260 : 320, big ? 120 : 150, 0.12, 0.3); noise(0.07, 'highpass', 5000, 2500, 0.3, 1.2); },
    shot(big) { if (!ok('shot', 60)) return; if (play(big ? 'gunbig' : 'gun', big ? 0.6 : 0.5)) return; noise(big ? 0.2 : 0.07, 'lowpass', big ? 1500 : 2600, 180, big ? 0.32 : 0.22, 0.8); tone('sine', big ? 170 : 240, 70, big ? 0.18 : 0.07, big ? 0.26 : 0.16); },   // Ecne's gun: a soft pop, a deeper one for her rocket (ecnegun.js)
    // a magician's own attack (combat.js): the original's cast, its bigger one on the last step of the combo
    mage(big) { if (!ok('cast', 70)) return; if (!play(big ? 'castbig' : 'cast', big ? 0.55 : 0.6)) { last.cast = 0; this.cast(big); } },
    cast(big) { if (!ok('cast', 70)) return; tone('triangle', 330, big ? 990 : 660, 0.22, 0.25); noise(0.2, 'bandpass', 1200, 5000, 0.2, 2); },
    // the pachinko summon (pachinko.js)
    // (2026-12-05, option A "Music box cabinet", see the helpers above)
    // a ball bouncing off a pin: a tiny high plink from the pentatonic scale, somewhere left to right
    pin() { if (!ok('pin', 45)) return; bell(NOTE(penta(10 + Math.floor(rand(0, 10)))), 0, 0.018, 0.25, rand(-0.7, 0.7), 0.4, [[1, 1]]); },
    // the reels spinning: soft plinks walking up the scale; step = the reel's position, so the walk follows its speed
    reelTick(step = 0) { if (!ok('reelTick', 45)) return; bell(NOTE(penta(step % 10) + 12), 0, 0.035, 0.16, 0, 0.25, [[1, 1], [2, 0.15]]); },
    // a reel landing: reel 0/1/2 = left/middle/right (its side in stereo), n = 0/1/2 = first/second/last to stop. A soft
    // thump and latch click, then a warm bell; the stops climb C5, E5, G5 so the three build into a chord
    reelStop(reel = 1, n = 0) {
      if (!ok('reelStop', 60)) return;
      const root = [72, 76, 79][Math.max(0, Math.min(2, n))], pan = REEL_PAN[reel] || 0;
      tonePan('sine', 170, 70, 0.14, 0.32, pan); clickPan(pan);
      bell(NOTE(root), 0.005, 0.11, 1.3, pan); bell(NOTE(root + 12), 0.005, 0.045, 0.9, pan);
    },
    // REACH: a gentle rising arpeggio over a swelling pad: anticipation, never an alarm
    reach() {
      if (!ok('reach', 300)) return;
      pad([NOTE(60), NOTE(67), NOTE(72)], 0, 2.0, 0.07, 'triangle', 400, 1800, 0.7);
      [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => bell(NOTE(n), i * 0.17, 0.06 + i * 0.006, 1.1, i % 2 ? 0.3 : -0.3));
    },
    // the jackpot: a soft low bloom, a music-box fanfare sweeping left to right, a ringing chord over a warm pad, and a
    // shower of chimes (the balls pouring out). A big pull gets the longer fanfare and more chimes
    jackpot(big) {
      if (!ok('jackpot', 400)) return;
      tone('sine', 110, 50, 0.7, 0.55);
      const fan = big ? [72, 76, 79, 84, 88, 91, 96] : [72, 76, 79, 84];
      fan.forEach((n, i) => bell(NOTE(n), 0.05 + i * 0.11, 0.09, 1.6, -0.4 + 0.8 * i / (fan.length - 1)));
      const end = 0.05 + fan.length * 0.11;
      bell(NOTE(84), end, 0.1, 2.4); bell(NOTE(88), end, 0.07, 2.4); bell(NOTE(91), end, 0.06, 2.4);
      pad([NOTE(60), NOTE(64), NOTE(67), NOTE(72)], end - 0.1, big ? 3.2 : 2.4, 0.06, 'sawtooth', 900, 2600, 0.25);
      for (let i = 0; i < (big ? 22 : 12); i++) bell(NOTE(penta(10 + Math.floor(rand(0, 10)))), end + 0.15 + i * 0.08, 0.035, 0.6, rand(-0.8, 0.8), 0.5);
    },
    pickup() { if (!ok('pickup', 60)) return; tone('square', 990, 990, 0.06, 0.12); tone('square', 1480, 1480, 0.09, 0.12, 0.06); },
    // ascended smite: a deep boom under the hit, a thunder crack and a shimmering chime
    smite() {
      if (!ok('smite', 70)) return;
      tone('sine', 95, 30, 0.42, 1); noise(0.32, 'lowpass', 2400, 90, 0.75, 0.6);
      noise(0.07, 'highpass', 8000, 3000, 0.55);
      tone('triangle', 1320, 1980, 0.22, 0.14, 0.02); tone('sine', 2640, 2640, 0.3, 0.08, 0.05);
    },
    // you are hit: the hurt sound alone, soft (2026-12-25, own hit sounds: combat.js fightSfx)
    ouch() { if (!ok('ouch', 120) || play('hurt', 0.4)) return; tone('sine', 150, 60, 0.14, 0.35); noise(0.06, 'bandpass', 900, 350, 0.2, 1); },
    hurt() { if (wav.hurt || !ok('hurt', 120)) return; tone('sawtooth', 220, 90, 0.16, 0.2); },
    // a failed fusion: broken = a glassy crack, tinkling shards and a sad falling "wah-wah"; protected = a shield's
    // chime and a gentle two-note fall
    fusionFail(prot) {
      if (!ok('fusionFail', 400)) return;
      if (prot) { tone('triangle', 1320, 1320, 0.25, 0.3); tone('sine', 1980, 1980, 0.35, 0.15, 0.03); tone('triangle', 520, 440, 0.25, 0.3, 0.3); tone('triangle', 440, 330, 0.35, 0.3, 0.55); return; }
      noise(0.09, 'highpass', 7000, 2500, 0.7); tone('square', 1800, 600, 0.06, 0.2);
      for (let i = 0; i < 5; i++) tone('triangle', 2400 - i * 260, 2200 - i * 260, 0.05, 0.12, 0.08 + i * 0.07);
      tone('triangle', 392, 370, 0.3, 0.35, 0.5); tone('triangle', 370, 349, 0.3, 0.35, 0.82); tone('triangle', 349, 262, 0.7, 0.35, 1.14);
    },
  };
})();
