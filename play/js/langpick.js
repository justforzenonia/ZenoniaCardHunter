'use strict';
// LANGUAGE PICKER + KEEP / REVERT (2026-12-02, the user: "able to pick what language you choose before you start the game,
// 1st time have to go into settings to change back add a revert button with 5 second screen to make sure").
//   FIRST RUN  before the title screen, a list of the game's languages, each written in its own language (Español, 日本語…)
//              with its English name beside it; the cursor starts on the device's own language. It shows once: on a browser or
//              phone with no hero saved and no language chosen yet (SET.langPicked, settings.js's zch_settings). A player who
//              already has a hero never sees it (they are marked as having chosen).
//   SETTINGS   the LANGUAGE row (DISPLAY tab) opens the same list (it used to step through the languages with left / right).
//   KEEP?      choosing a language that changes the words on screen shows them at once, with a 5 second countdown: "Keep this
//              language?" in the new language and in English, KEEP and REVERT. Nothing pressed in 5 seconds = back to the
//              language before (like a screen-resolution confirm), so a player who picked one they cannot read gets back.
//              Revert (or Esc) returns to the list. Only KEEP saves the choice (SET.lang), so closing the game mid-countdown
//              keeps the old language too.
// Keys: up / down choose, Enter picks (Space too while nothing is typed; letters go into the SEARCH below), Esc back (Settings only); on KEEP?: left / right / Tab move,
// Enter picks the lit button, Esc reverts. A gamepad works through its menu keys. Mouse: pointing lights a row or button, a
// click picks it. Touch: a tap picks. The first press after a screen opens is ignored (LPK.guard), so a double press can't
// keep a language by accident; REVERT is the lit button at first.
// Loaded last (boot.js), so it wraps the title screen and the Settings page from outside.
const LPK = { cur: null, guard: 350, wait: 5000, W: 316, rh: 17, qMax: 16 };
// the few lines of these two screens, in every language (the dictionaries do not know new text yet, and these must read right
// before a dictionary has loaded)
const LPK_T = {
  en:  { keep: 'Keep', revert: 'Revert', ask: 'Keep this language?', back: 'Going back in {n}…', pick: 'Choose your language' },
  es:  { keep: 'Mantener', revert: 'Revertir', ask: '¿Mantener este idioma?', back: 'Volviendo en {n}…', pick: 'Elige tu idioma' },
  pt:  { keep: 'Manter', revert: 'Reverter', ask: 'Manter este idioma?', back: 'Voltando em {n}…', pick: 'Escolha seu idioma' },
  fr:  { keep: 'Garder', revert: 'Annuler', ask: 'Garder cette langue ?', back: 'Retour dans {n}…', pick: 'Choisissez votre langue' },
  de:  { keep: 'Behalten', revert: 'Zurück', ask: 'Diese Sprache behalten?', back: 'Zurück in {n}…', pick: 'Wähle deine Sprache' },
  fil: { keep: 'Panatilihin', revert: 'Ibalik', ask: 'Panatilihin ang wikang ito?', back: 'Babalik sa loob ng {n}…', pick: 'Piliin ang iyong wika' },
  ja:  { keep: 'このまま', revert: '元に戻す', ask: 'この言語にしますか？', back: '{n}秒後に元に戻ります…', pick: '言語を選んでください' },
  vi:  { keep: 'Giữ', revert: 'Hoàn tác', ask: 'Giữ ngôn ngữ này?', back: 'Quay lại sau {n} giây…', pick: 'Chọn ngôn ngữ của bạn' },
};
const LPK_EN = { en: '', auto: 'Device language', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', fil: 'Filipino', ja: 'Japanese', vi: 'Vietnamese' };
// SEARCH (2026-12-02, the user: "have an easy search function for language"): typing filters the list at once. A language is
// found by its own name, its English name, its code or a few other names people type (accents and capitals do not matter:
// "espanol", "castellano", "tagalog", "nihongo", "brasil"...). On a phone a tap on the search box brings up its keyboard
// (phonetype.js). Backspace takes off a letter, Esc clears the search first (then goes back, in Settings).
const LPK_ALSO = { en: 'english ingles anglais englisch eigo 英語', auto: 'auto device system phone automatic',
  es: 'spanish castellano espanol espagnol spanisch スペイン語', pt: 'portuguese portugues brasil brazil brazilian ポルトガル語',
  fr: 'french francais francaise フランス語', de: 'german deutsch allemand aleman ドイツ語',
  fil: 'filipino pilipino tagalog philippines pinoy tl', ja: 'japanese nihongo nippongo japan japones japonais 日本語 にほんご',
  vi: 'vietnamese tieng viet viet nam vietnam vietnamien vietnamita ベトナム語' };
const lpkFold = str => String(str).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// the rows that match the search (indices into LANGS)
function lpkMatches(q) {
  const f = lpkFold(q).trim(), all = LANGS.map((L, i) => i); if (!f) return all;
  const words = i => { const L = LANGS[i]; return lpkFold(`${L[0]} ${L[1]} ${LPK_EN[L[0]] || ''} ${LPK_ALSO[L[0]] || ''}`); };
  // (a name that STARTS with what was typed first: "e" finds English and Español, not every name with an e in it; if no
  // name starts so, any name that holds it)
  const starts = all.filter(i => words(i).split(/[\s·]+/).some(w => w.startsWith(f)) || words(i).startsWith(f));
  return starts.length ? starts : all.filter(i => words(i).includes(f));
}
const lpkCode = want => (want === 'auto' ? langAuto() : want || 'en');
const lpkT = code => LPK_T[code] || LPK_T.en;
// text drawn as written: tr() (i18n.js) leaves alone what is already in I18N.out, so "Keep" stays English on the English line
function lpkText(str, x, y, col, size, align = 'center') { str = String(str); try { I18N.out.add(str); } catch (e) {} text(str, x, y, col, size, align); }
function lpkTitle(str, y, size) { str = String(str); try { I18N.out.add(str); } catch (e) {} goldTitle(str, VW / 2, y, size, performance.now()); }
const lpkMoved = S => { const mv = mouse.x !== S.mx || mouse.y !== S.my; S.mx = mouse.x; S.my = mouse.y; return mv; };
const lpkEat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
// open the list. mode 'first' (before the title) or 'settings' (m: the pause menu showing Settings)
function lpkOpen(mode, m) {
  const want = mode === 'first' ? langAuto() : SET.lang || 'en';
  LPK.cur = { mode, m, stage: 'list', q: '', typing: false, sel: Math.max(0, LANGS.findIndex(L => L[0] === want)), at: performance.now(), mx: mouse.x, my: mouse.y };
  if (m) m.view = 'langpick';
}
function lpkClose() {
  const C = LPK.cur; LPK.cur = null; if (!C) return;
  if (C.mode === 'first') { SET.langPicked = 1; setSave(); }
  else if (C.m) { C.m.view = 'settings'; C.m.t = 0; }
}
// (the panel keeps its height while the search narrows the list, so it never jumps; the search box sits under the heading)
function lpkListBox() {
  const n = LANGS.length, W = LPK.W, H = 76 + n * LPK.rh + 22, x = Math.round((VW - W) / 2), y = Math.round((VH - H) / 2);
  return { x, y, w: W, h: H, rowY: i => y + 76 + i * LPK.rh + LPK.rh / 2, field: { x: x + 26, y: y + 49, w: W - 52, h: 17 } };
}
function lpkAskBox() { const W = 330, H = 158; return { x: Math.round((VW - W) / 2), y: Math.round((VH - H) / 2), w: W, h: H }; }
function lpkBtn(i) {
  const C = LPK.cur, B = lpkAskBox(), code = C ? C.code : 'en', T = lpkT(code), E = LPK_T.en;
  const label = code === 'en' ? (i ? E.revert : E.keep) : (i ? `${T.revert} · ${E.revert}` : `${T.keep} · ${E.keep}`);
  return { x: VW / 2 - 132 + i * 140, y: B.y + B.h - 32, w: 124, h: 20, label, primary: !!C && C.bsel === i, col: i ? '#c8d0de' : '#8fffb0' };
}
// a language was chosen from the list
function lpkChoose(want) {
  const C = LPK.cur; C.typing = false;
  const prev = SET.lang || 'en';
  if (lpkCode(want) === lpkCode(prev)) {   // (the words on screen stay the same: nothing to confirm)
    if (want !== prev) { SET.lang = want; setSave(); langSet(want); }
    return lpkClose();
  }
  Object.assign(C, { stage: 'ask', want, prev, code: lpkCode(want), bsel: 1, at: performance.now() });
  langSet(want);   // (shown at once; SET.lang is saved only on KEEP)
}
function lpkKeep() { const C = LPK.cur; SET.lang = C.want; setSave(); try { GAME.toast(`${langLabel(C.want)} ✓`, '#8fffb0'); } catch (e) {} lpkClose(); }
function lpkRevert() {
  const C = LPK.cur; langSet(C.prev);
  Object.assign(C, { stage: 'list', at: performance.now() });
}
// true while one of the two screens is up (the screen under it then gets no input)
function lpkUpdate() {
  const C = LPK.cur; if (!C) return false;
  const now = performance.now(), mv = lpkMoved(C);
  if (C.stage === 'ask' && now - C.at >= LPK.wait) { lpkEat(); lpkRevert(); return true; }   // (5 seconds, nothing pressed: back)
  if (now - C.at < LPK.guard) { lpkEat(); return true; }
  const ok = hit('Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyF'), back = hit('Escape', 'Backspace');
  if (C.stage === 'list') {
    const B = lpkListBox(), F = B.field, inF = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h;
    // the search: typed letters (a keyboard, or the phone's keyboard through phonetype.js) go into it (a space only after a letter)
    const q0 = C.q;
    for (const ch of typed) if (ch.length === 1 && ch >= ' ' && (ch !== ' ' || C.q) && C.q.length < LPK.qMax) C.q += ch;
    let doBack = false;
    if (hit('Backspace')) { if (C.q) C.q = C.q.slice(0, -1); else doBack = C.mode === 'settings'; }
    if (hit('Escape')) { if (C.q) C.q = ''; else doBack = C.mode === 'settings'; }
    // (a click or tap on the box starts typing, which brings a phone's keyboard up; the ✕ at its end clears it)
    if (mouse.click && inF) { if (C.q && mouse.x > F.x + F.w - 16) C.q = ''; else C.typing = true; }
    const vis = lpkMatches(C.q); C.vis = vis;
    if (C.q !== q0 && vis.length && !vis.includes(C.sel)) C.sel = vis[0];   // (the cursor goes to the first match)
    const at = vis.indexOf(C.sel), n = vis.length;
    if (n && hit('ArrowUp')) C.sel = vis[at < 0 ? 0 : (at + n - 1) % n];
    if (n && hit('ArrowDown')) C.sel = vis[at < 0 ? 0 : (at + 1) % n];
    // (Enter picks the lit row, or the first match; Space picks only while nothing is typed, so it can go into the search)
    const go = hit('Enter', 'NumpadEnter') || (hit('Space') && !q0 && !C.q);
    let pick = go && n ? (vis.includes(C.sel) ? C.sel : vis[0]) : null;
    vis.forEach((li, i) => {
      const ry = B.rowY(i), inRow = mouse.x >= B.x + 10 && mouse.x < B.x + B.w - 10 && mouse.y >= ry - LPK.rh / 2 && mouse.y < ry + LPK.rh / 2;
      if (inRow && mv) C.sel = li;
      if (inRow && mouse.click) pick = li;
    });
    lpkEat();
    if (pick != null) lpkChoose(LANGS[pick][0]);
    else if (doBack) lpkClose();
    return true;
  }
  const K = lpkBtn(0), R = lpkBtn(1), over = b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
  let pick = null;
  if (mouse.click && over(K)) pick = 0; else if (mouse.click && over(R)) pick = 1;
  else if (back) pick = 1; else if (ok) pick = C.bsel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) C.bsel = 1 - C.bsel;
  if (mv && over(K)) C.bsel = 0; else if (mv && over(R)) C.bsel = 1;
  lpkEat();
  if (pick === 0) lpkKeep(); else if (pick === 1) lpkRevert();
  return true;
}
function lpkDraw(now) {
  const C = LPK.cur; if (!C) return;
  ctx.save();
  const fade = Math.min(1, (now - C.at) / 220);   // (a soft fade in for each screen)
  ctx.fillStyle = `rgba(6,6,14,${C.mode === 'first' ? 0.55 : 0.7})`; ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 0.35 + 0.65 * fade;
  if (C.stage === 'list') lpkDrawList(C, now); else lpkDrawAsk(C, now);
  ctx.restore();
}
function lpkDrawList(C, now) {
  const B = lpkListBox(), cur = lpkCode(SET.lang || 'en');
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(lpkT(cur).pick, B.y + 22, 12);
  // under it, "choose your language" gently in each of the others in turn
  const others = Object.keys(LPK_T).filter(c => c !== cur), k = Math.floor(now / 2400) % others.length, ph = (now % 2400) / 2400;
  const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(1, ph * 5, (1 - ph) * 5);
  lpkText(LPK_T[others[k]].pick, VW / 2, B.y + 38, '#d8d0e8', 8);
  ctx.globalAlpha = a;
  // the search box: what is typed, a soft blinking caret and a ✕ to clear; empty, it says how to search
  { const F = B.field, on = C.typing || !!C.q, touch = typeof TOUCH !== 'undefined' && TOUCH.on, cy = F.y + F.h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#9fd8ff' : 'rgba(200,192,216,0.45)'; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
    lpkText('⌕', F.x + 9, cy, '#c8c0d8', 9);
    if (C.q) {
      lpkText(C.q, F.x + 18, cy, '#ffffff', 8.5, 'left');
      if (Math.floor(now / 530) % 2 === 0) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(F.x + 19 + textW(C.q, 8.5), cy - 5, 1, 10); }
      lpkText('✕', F.x + F.w - 9, cy, '#e8e2cf', 8);
    } else lpkText(touch ? 'Tap here to search' : 'Type to search…', F.x + 18, cy, '#b8b0c8', 7.5, 'left');
  }
  const vis = C.vis || lpkMatches(C.q || '');
  if (!vis.length) {
    lpkText(`No language matches "${C.q}"`, VW / 2, B.rowY(2), '#ffe9a8', 8.5);
    lpkText('Backspace or ✕ clears the search', VW / 2, B.rowY(3), '#c8c0d8', 7.5);
  }
  vis.forEach((li, i) => {
    const L = LANGS[li], ry = B.rowY(i), sel = li === C.sel, mine = C.mode === 'settings' && L[0] === (SET.lang || 'en');
    if (sel) { ctx.fillStyle = 'rgba(159,216,255,0.16)'; rrect(ctx, B.x + 14, ry - LPK.rh / 2 + 1, B.w - 28, LPK.rh - 2, 4); ctx.fill(); }
    lpkText(L[0] === 'auto' ? langLabel('auto') : L[1], B.x + 26, ry, sel ? '#ffffff' : '#e8e2cf', 9, 'left');
    lpkText(`${LPK_EN[L[0]] || ''}${mine ? '  ✓' : ''}`, B.x + B.w - 26, ry, sel ? '#9fd8ff' : '#c8c0d8', 7.5, 'right');
  });
  lpkText(C.mode === 'first' ? 'Type to search · ↑↓ choose · Enter or tap to pick' : 'Type to search · ↑↓ choose · Enter or tap to pick · Esc back', VW / 2, B.y + B.h - 14, '#c8c0b0', 7);
}
function lpkDrawAsk(C, now) {
  const B = lpkAskBox(), T = lpkT(C.code), E = LPK_T.en, en = C.code === 'en';
  const left = Math.max(0, LPK.wait - (now - C.at)), n = Math.max(1, Math.ceil(left / 1000));
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(T.ask, B.y + 25, 12);
  if (!en) lpkText(E.ask, VW / 2, B.y + 42, '#e8e2cf', 8);
  lpkText(String(n), VW / 2, B.y + 64, '#ffe9a8', 16);
  lpkText(T.back.replace('{n}', n), VW / 2, B.y + 86, '#f0e6d2', 8);
  lpkText(`Going back to ${langLabel(C.prev)} in ${n}…`, VW / 2, B.y + 99, '#c8c0d8', 7);
  // the time left, as a calm line that shortens
  const bw = B.w - 60, bx = B.x + 30, by = B.y + B.h - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, bx, by, bw, 3, 1.5); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; rrect(ctx, bx, by, Math.max(2, bw * left / LPK.wait), 3, 1.5); ctx.fill();
  for (const i of [0, 1]) { const b = lpkBtn(i); try { I18N.out.add(b.label); } catch (e) {} popupButton(b, now); }
}
// FIRST RUN: the title screen's first frame opens the list (a player with a hero is marked as having chosen, and never sees it)
{
  const bu = MAIN_MENU_UPDATE.title, bd = MAIN_MENU_DRAW.title; let checked = false;
  MAIN_MENU_UPDATE.title = (g, m, d) => {
    if (!checked) {
      checked = true;
      if (!SET.langPicked) { if (g.saved) { SET.langPicked = 1; setSave(); } else lpkOpen('first', null); }
    }
    if (LPK.cur && LPK.cur.mode === 'first') { lpkUpdate(); return; }
    return bu(g, m, d);
  };
  // (the title's own menu waits underneath until a language is chosen; the town behind it still shows)
  MAIN_MENU_DRAW.title = (g, m, t) => (LPK.cur && LPK.cur.mode === 'first' ? lpkDraw(t) : bd(g, m, t));
}
// SETTINGS: the LANGUAGE row opens the list (the pause menu's own view 'langpick', so the menu under it is never swapped out)
{
  const R = SET_ROWS.find(r => r.id === 'lang');
  if (R) { R.steps = null; R.label = () => langLabel(SET.lang || 'en'); R.act = () => { const g = window.GAME; if (g && g.menu) lpkOpen('settings', g.menu); }; }
  const up = updatePause, dp = drawPause;
  updatePause = (game, m, dt) => {
    if (m.view === 'langpick') { if (!LPK.cur || LPK.cur.m !== m) { m.view = 'settings'; return; } lpkUpdate(); return; }
    return up(game, m, dt);
  };
  drawPause = (game, m, now) => {
    if (m.view !== 'langpick') return dp(game, m, now);
    m.view = 'settings'; try { dp(game, m, now); } finally { m.view = 'langpick'; }   // (the Settings page, under the dim)
    lpkDraw(now);
  };
}
// (a phone shows its keyboard only from inside a tap: a tap on the search box opens phonetype.js's hidden text box at once)
addEventListener('pointerup', e => {
  const C = LPK.cur; if (!C || C.stage !== 'list' || e.pointerType === 'mouse' || typeof window.ptOpen !== 'function') return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height, F = lpkListBox().field;
  if (x >= F.x && x < F.x + F.w && y >= F.y && y < F.y + F.h) { C.typing = true; window.ptOpen(); }
});

// FONTS PER LANGUAGE (2026-12-02, Vietnamese added): the cozy font, Fredoka, has no ơ, ư, ạ, ệ and most other Vietnamese
// letters, so a Vietnamese word would mix two fonts letter by letter. While a language listed here is on, the game's text uses
// a font that has all its letters: Baloo 2 (assets/fonts/Baloo2.ttf, SIL Open Font License; round and soft like Fredoka, the
// user said "yes download it" for a rounder one, 2026-12-02), with Lato ("ZCH Lato", talkcircuit.js) behind it until it has
// loaded; any other language gets the font back. core.js FONT is swapped and its label caches dropped (TEXT_MEMO follows FONT by itself). Checked each
// frame, so Fredoka finishing its load later (core.js sets FONT then) can't undo it.
const LPK_FONT = { vi: '"ZCH Baloo 2", "ZCH Lato", Tahoma, Verdana, sans-serif' };
try { new FontFace('ZCH Baloo 2', 'url(assets/fonts/Baloo2.ttf)', { weight: '400 800' }).load().then(f => { document.fonts.add(f); LPK_FS.ready = false; }).catch(() => {}); } catch (e) {}
// (its line in the credits, beside the game's other fonts)
try { if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Baloo/.test(r.name))) { const at = CREDITS.findIndex(r => /^Fredoka/.test(r.name)) + 1; CREDITS.splice(at > 0 ? at : CREDITS.length, 0, { name: 'Baloo 2 (the font for Vietnamese)', sub: 'The Baloo 2 Project Authors (Ek Type) · SIL Open Font License 1.1' }); } } catch (e) {}
const LPK_FS = { base: null, ready: false };
(function lpkFontTick() {
  requestAnimationFrame(lpkFontTick);
  try {
    const want = typeof I18N !== 'undefined' && LPK_FONT[I18N.lang], over = Object.values(LPK_FONT).includes(FONT);
    if (!over) LPK_FS.base = FONT;
    const set = f => { FONT = f; PIX.clear(); TEXTW_MEMO.clear(); };
    if (want && FONT !== want) set(want);
    else if (!want && over) set(LPK_FS.base || '"Fredoka", Tahoma, Verdana, sans-serif');
    // (labels drawn before Lato had loaded used Tahoma: all drawn again once, when it is there)
    if (!LPK_FS.ready && document.fonts && document.fonts.check('12px "ZCH Baloo 2"')) { LPK_FS.ready = true; PIX.clear(); TEXTW_MEMO.clear(); }
  } catch (e) {}
})();
// (and a single label with Vietnamese letters while another language is on, such as "Tiếng Việt" in the language list or the
// LANGUAGE row, is drawn in that font too, so no word is half one font and half another)
const LPK_VI_RE = /[ăđơưĂĐƠƯẠ-ỹ]/;
{
  const pt = pixText, tw = textW;
  const withLato = (str, fn) => {
    if (typeof str !== 'string' || !LPK_VI_RE.test(str) || FONT === LPK_FONT.vi) return fn();
    const f = FONT; FONT = LPK_FONT.vi; try { return fn(); } finally { FONT = f; }
  };
  pixText = (str, ...a) => withLato(str, () => pt(str, ...a));
  textW = (str, ...a) => withLato(str, () => tw(str, ...a));
}
